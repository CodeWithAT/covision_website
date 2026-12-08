import type Lenis from 'lenis'

let globalLenisInstance: Lenis | null = null

export function setLenisInstance(instance: Lenis | null): void {
  globalLenisInstance = instance
}

export function getLenisInstance(): Lenis | null {
  return globalLenisInstance
}
