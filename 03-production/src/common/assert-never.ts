/** Компілятор перевіряє, що switch обробив усі варіанти union. */
export function assertNever(value: never): never {
  throw new Error(`Необроблений варіант: ${JSON.stringify(value)}`);
}
