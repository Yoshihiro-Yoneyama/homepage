export type StackRow = {
  readonly label: string;
  readonly value: string;
};

export const techStack: readonly StackRow[] = [
  { label: "BACKEND", value: "Java, Kotlin, Spring Boot" },
  { label: "FRONTEND", value: "TypeScript, React" },
  { label: "DATA", value: "PostgreSQL, Flyway, jOOQ" },
  { label: "INFRA", value: "Docker, nginx, traefik, Raspberry Pi" },
  { label: "DESIGN", value: "DDD, CQRS, UI/UX" },
  { label: "AI", value: "Claude" },
];
