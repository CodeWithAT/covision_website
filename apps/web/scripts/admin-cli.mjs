import crypto from 'node:crypto'
import readline from 'node:readline'
import pg from 'pg'

const { Pool } = pg

const VALID_ROLES = new Set([
  'super_admin',
  'admin',
  'sales_manager',
  'marketing_admin',
  'editor',
  'viewer',
])

const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[\d\W]).{12,128}$/

function hashPasswordScrypt(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `scrypt$${salt}$${derived}`
}

function parseFlags(argv) {
  const args = {}
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i]
    if (!token.startsWith('--')) continue
    const eqIndex = token.indexOf('=')
    if (eqIndex !== -1) {
      args[token.slice(2, eqIndex)] = token.slice(eqIndex + 1)
    } else {
      const key = token.slice(2)
      const next = argv[i + 1]
      if (next && !next.startsWith('--')) {
        args[key] = next
        i += 1
      } else {
        args[key] = 'true'
      }
    }
  }
  return args
}

function resolveDatabaseUrl() {
  const url = process.env.DATABASE_URL?.trim() || process.env.APP_DATABASE_URL?.trim()
  if (!url) {
    throw new Error('DATABASE_URL or APP_DATABASE_URL must be set.')
  }
  return url
}

async function readStdinSecret() {
  const chunks = []
  for await (const chunk of process.stdin) {
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8').replace(/\r?\n$/, '')
}

async function promptHiddenPassword(label) {
  if (!process.stdin.isTTY) {
    throw new Error(
      'Cannot prompt interactively without a TTY. Pass --password-env=<ENV_VAR> or --password-stdin.',
    )
  }
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    })
    const origWrite = rl._writeToOutput
    rl._writeToOutput = function (str) {
      if (rl.stdoutMuted) {
        rl.output.write('*')
      } else {
        origWrite.call(rl, str)
      }
    }
    rl.stdoutMuted = false
    rl.question(label, (answer) => {
      rl.close()
      process.stdout.write('\n')
      resolve(answer)
    })
    rl.stdoutMuted = true
  })
}

async function resolvePasswordSecret(flags, { required }) {
  if (flags.password !== undefined) {
    throw new Error(
      'Passing raw --password on the command line is disabled for security. Use --password-env=<ENV_VAR>, --password-stdin, or interactive prompt.',
    )
  }

  if (flags['password-env']) {
    const varName = String(flags['password-env'])
    const val = process.env[varName]
    if (!val) {
      throw new Error(`Environment variable '${varName}' is empty or unset.`)
    }
    return val
  }

  if (flags['password-stdin'] === 'true') {
    const val = await readStdinSecret()
    if (!val && required) {
      throw new Error('No password provided on stdin.')
    }
    return val
  }

  if (flags.interactive === 'true' || required) {
    const first = await promptHiddenPassword('Enter admin password (12+ chars): ')
    const confirm = await promptHiddenPassword('Confirm admin password: ')
    if (first !== confirm) {
      throw new Error('Password confirmation did not match.')
    }
    return first
  }

  return null
}

function validatePasswordStrength(password) {
  if (!PASSWORD_COMPLEXITY_REGEX.test(password)) {
    throw new Error(
      'Password must be 12-128 characters and include uppercase, lowercase, and a number or symbol.',
    )
  }
}

function validateEmail(raw) {
  const email = String(raw || '').trim().toLowerCase()
  if (!email || email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Valid --email is required.')
  }
  return email
}

function validateRole(raw) {
  const role = String(raw || '').trim()
  if (!VALID_ROLES.has(role)) {
    throw new Error(`Invalid --role '${role}'. Allowed: ${Array.from(VALID_ROLES).join(', ')}`)
  }
  return role
}

async function main() {
  const command = process.argv[2]
  const flags = parseFlags(process.argv.slice(3))

  if (!command || command === '--help' || command === '-h') {
    console.log(
      [
        'CoVision Operations Admin CLI (covision_app DB)',
        'Security: No default passwords. Raw --password CLI argument is rejected.',
        '',
        'Commands:',
        '  list-users',
        '  create-admin --email <email> --name <displayName> --role <role> [--password-env <VAR> | --password-stdin | --interactive]',
        '  update-user  --email <email> [--role <role>] [--name <displayName>] [--active true|false] [--password-env <VAR> | --password-stdin]',
      ].join('\n'),
    )
    return
  }

  const pool = new Pool({ connectionString: resolveDatabaseUrl(), max: 2 })
  try {
    if (command === 'list-users') {
      const result = await pool.query(
        'SELECT id, email, display_name, role, is_active, last_login_at, created_at FROM admin_users ORDER BY created_at ASC',
      )
      console.table(result.rows)
      return
    }

    if (command === 'create-admin' || command === 'create-user') {
      const email = validateEmail(flags.email)
      const displayName = String(flags.name || '').trim()
      const role = validateRole(flags.role || 'super_admin')

      if (displayName.length < 2 || displayName.length > 160) {
        throw new Error('--name must be between 2 and 160 characters.')
      }

      const password = await resolvePasswordSecret(flags, { required: true })
      validatePasswordStrength(password)
      const passwordHash = hashPasswordScrypt(password)

      const client = await pool.connect()
      try {
        await client.query('BEGIN')
        const existing = await client.query(
          'SELECT id FROM admin_users WHERE email = $1 LIMIT 1',
          [email],
        )
        if (existing.rows[0]) {
          throw new Error(
            `DUPLICATE_EMAIL: An operations admin already exists for '${email}'. Use 'update-user' to modify roles or reset credentials intentionally.`,
          )
        }

        const insertedRes = await client.query(
          `
          INSERT INTO admin_users (email, display_name, role, password_hash, is_active)
          VALUES ($1, $2, $3, $4, TRUE)
          RETURNING id, display_name, role, is_active
          `,
          [email, displayName, role, passwordHash],
        )
        const user = insertedRes.rows[0]

        await client.query(
          `
          INSERT INTO audit_logs (actor_type, actor_id, action, resource_type, resource_id, metadata)
          VALUES ('system', 'admin-cli', 'admin_user.cli_created', 'admin_user', $1, $2::jsonb)
          `,
          [user.id, JSON.stringify({ role: user.role, isActive: user.is_active })],
        )
        await client.query('COMMIT')
        console.log(
          `Admin created: id=${user.id} role=${user.role} active=${user.is_active}`,
        )
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {})
        throw err
      } finally {
        client.release()
      }
      return
    }

    if (command === 'update-user') {
      const email = validateEmail(flags.email)
      const hasName = flags.name !== undefined
      const hasRole = flags.role !== undefined
      const hasActive = flags.active !== undefined
      const nextPassword = await resolvePasswordSecret(flags, { required: false })

      if (!hasName && !hasRole && !hasActive && !nextPassword) {
        throw new Error('Specify at least one change: --name, --role, --active, or password.')
      }

      const displayName = hasName ? String(flags.name || '').trim() : undefined
      if (displayName !== undefined && (displayName.length < 2 || displayName.length > 160)) {
        throw new Error('--name must be between 2 and 160 characters.')
      }
      const nextRole = hasRole ? validateRole(flags.role) : undefined
      let nextActive = undefined
      if (hasActive) {
        const rawActive = String(flags.active).trim().toLowerCase()
        if (rawActive !== 'true' && rawActive !== 'false') {
          throw new Error("--active must be 'true' or 'false'.")
        }
        nextActive = rawActive === 'true'
      }
      if (nextPassword) {
        validatePasswordStrength(nextPassword)
      }

      const client = await pool.connect()
      try {
        await client.query('BEGIN')
        const existingRes = await client.query(
          'SELECT id, display_name, role, is_active, password_hash FROM admin_users WHERE email = $1 FOR UPDATE',
          [email],
        )
        const existing = existingRes.rows[0]
        if (!existing) {
          throw new Error(`USER_NOT_FOUND: No operations admin found for '${email}'.`)
        }

        const updatedRes = await client.query(
          `
          UPDATE admin_users
          SET display_name = $2,
              role = $3,
              is_active = $4,
              password_hash = $5,
              updated_at = NOW()
          WHERE id = $1
          RETURNING id, display_name, role, is_active
          `,
          [
            existing.id,
            displayName ?? existing.display_name,
            nextRole ?? existing.role,
            nextActive !== undefined ? nextActive : existing.is_active,
            nextPassword ? hashPasswordScrypt(nextPassword) : existing.password_hash,
          ],
        )
        const updated = updatedRes.rows[0]

        const shouldRevoke =
          (nextRole !== undefined && nextRole !== existing.role) ||
          nextActive === false ||
          Boolean(nextPassword)

        let revokedCount = 0
        if (shouldRevoke) {
          const revRes = await client.query(
            'UPDATE admin_sessions SET revoked_at = NOW() WHERE admin_user_id = $1 AND revoked_at IS NULL',
            [existing.id],
          )
          revokedCount = revRes.rowCount || 0
        }

        await client.query(
          `
          INSERT INTO audit_logs (actor_type, actor_id, action, resource_type, resource_id, metadata)
          VALUES ('system', 'admin-cli', 'admin_user.cli_updated', 'admin_user', $1, $2::jsonb)
          `,
          [
            updated.id,
            JSON.stringify({
              previousRole: existing.role,
              newRole: updated.role,
              previousActive: existing.is_active,
              newActive: updated.is_active,
              passwordReset: Boolean(nextPassword),
              sessionsRevoked: revokedCount,
            }),
          ],
        )

        await client.query('COMMIT')
        console.log(
          `Admin updated: id=${updated.id} role=${updated.role} active=${updated.is_active} sessionsRevoked=${revokedCount}`,
        )
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {})
        throw err
      } finally {
        client.release()
      }
      return
    }

    throw new Error(`Unknown command: ${command}`)
  } finally {
    await pool.end()
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err))
  process.exit(1)
})
