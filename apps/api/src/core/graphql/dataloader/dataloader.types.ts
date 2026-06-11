// Заглушка під майбутні DataLoader-и.
// Реальні loader-и додаються разом з відносинами між таблицями (наприклад,
// `usersByOrgId: DataLoader<string, User[]>`).
export interface AppDataLoaders {
  readonly _placeholder?: never;
}
