const DANGEROUS_HTML_OR_SCRIPT = /<\s*(script|iframe|object|embed|svg|style)\b|javascript\s*:|data\s*:text\/html|on[a-z]+\s*=/i;

export function isSafeHttpOrRelativeUrl(rawValue) {
  if (typeof rawValue !== 'string') return false;
  const trimmed = rawValue.trim();
  if (!trimmed) return false;
  for (let i = 0; i < trimmed.length; i += 1) {
    const code = trimmed.charCodeAt(i);
    if (code < 32 || code === 127) return false;
  }
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function assertSafeText(text, context = 'text') {
  if (typeof text !== 'string') {
    throw new Error(`Expected string for ${context}`);
  }
  if (DANGEROUS_HTML_OR_SCRIPT.test(text)) {
    throw new Error(`Unsafe HTML/script pattern detected in ${context}`);
  }
  return text;
}

function buildTextNode(run, context) {
  const textValue = typeof run === 'string' ? run : run?.text ?? '';
  assertSafeText(textValue, context);
  let format = 0;
  if (typeof run === 'object' && run !== null) {
    if (run.bold) format |= 1;
    if (run.italic) format |= 2;
    if (run.code) format |= 16;
  }
  return {
    type: 'text',
    detail: 0,
    format,
    mode: 'normal',
    style: '',
    text: textValue,
    version: 1,
  };
}

function buildInlineNodes(runs, context) {
  const items = Array.isArray(runs) ? runs : [runs];
  const nodes = [];
  items.forEach((run, idx) => {
    if (typeof run === 'object' && run !== null && run.href) {
      if (!isSafeHttpOrRelativeUrl(run.href)) {
        throw new Error(`Unsafe link URL "${run.href}" in ${context}`);
      }
      const isExternal = run.href.startsWith('http://') || run.href.startsWith('https://');
      nodes.push({
        type: 'link',
        version: 3,
        url: run.href,
        direction: 'ltr',
        format: '',
        indent: 0,
        fields: {
          linkType: 'custom',
          url: run.href,
          newTab: isExternal,
        },
        children: [buildTextNode({ ...run, text: run.text || run.href }, `${context}.link[${idx}]`)],
      });
      return;
    }
    nodes.push(buildTextNode(run, `${context}.run[${idx}]`));
  });
  return nodes;
}

export function buildLexicalDocument(blocks, context = 'richText') {
  if (!Array.isArray(blocks) || blocks.length === 0) {
    throw new Error(`buildLexicalDocument requires non-empty blocks array (${context})`);
  }

  const children = blocks.map((block, index) => {
    const ctx = `${context}[${index}]`;
    if (typeof block === 'string') {
      return {
        type: 'paragraph',
        direction: 'ltr',
        format: '',
        indent: 0,
        version: 1,
        textFormat: 0,
        textStyle: '',
        children: buildInlineNodes(block, ctx),
      };
    }

    if (block.type === 'heading') {
      const tag = block.tag === 'h3' || block.tag === 'h4' ? block.tag : 'h2';
      return {
        type: 'heading',
        tag,
        direction: 'ltr',
        format: '',
        indent: 0,
        version: 1,
        children: buildInlineNodes(block.runs ?? block.text ?? '', ctx),
      };
    }

    if (block.type === 'list') {
      const listType = block.listType === 'number' ? 'number' : 'bullet';
      const items = Array.isArray(block.items) ? block.items : [];
      return {
        type: 'list',
        listType,
        tag: listType === 'number' ? 'ol' : 'ul',
        start: 1,
        direction: 'ltr',
        format: '',
        indent: 0,
        version: 1,
        children: items.map((item, itemIdx) => ({
          type: 'listitem',
          value: itemIdx + 1,
          direction: 'ltr',
          format: '',
          indent: 0,
          version: 1,
          children: buildInlineNodes(item, `${ctx}.item[${itemIdx}]`),
        })),
      };
    }

    if (block.type === 'quote') {
      return {
        type: 'quote',
        direction: 'ltr',
        format: '',
        indent: 0,
        version: 1,
        children: buildInlineNodes(block.runs ?? block.text ?? '', ctx),
      };
    }

    return {
      type: 'paragraph',
      direction: 'ltr',
      format: '',
      indent: 0,
      version: 1,
      textFormat: 0,
      textStyle: '',
      children: buildInlineNodes(block.runs ?? block.text ?? '', ctx),
    };
  });

  return {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      direction: 'ltr',
      children,
    },
  };
}

export function validateLexicalDocument(doc) {
  if (!doc || typeof doc !== 'object' || !doc.root || doc.root.type !== 'root') {
    return { valid: false, error: 'Missing root node' };
  }
  if (!Array.isArray(doc.root.children) || doc.root.children.length === 0) {
    return { valid: false, error: 'Root children empty' };
  }
  const serialized = JSON.stringify(doc);
  if (DANGEROUS_HTML_OR_SCRIPT.test(serialized)) {
    return { valid: false, error: 'Unsafe script/HTML pattern found inside Lexical JSON' };
  }
  return { valid: true };
}

export function extractPlainTextFromLexical(doc) {
  const parts = [];
  function visit(node) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'text' && typeof node.text === 'string') {
      parts.push(node.text);
    }
    if (Array.isArray(node.children)) {
      for (const child of node.children) visit(child);
    }
  }
  visit(doc?.root);
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}
