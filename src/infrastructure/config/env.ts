import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().url("DATABASE_URL must be a valid connection URL"),
  ALLOWED_ORIGINS: z.string().default("http://localhost:3000"),
});

const clientEnvSchema = z.object({
  NEXT_PUBLIC_SOCKET_URL: z.string().url().default("http://localhost:3000"),
});

const isServer = typeof window === "undefined";

const getEnv = () => {
  if (isServer) {
    const parsedServer = serverEnvSchema.safeParse(process.env);
    const parsedClient = clientEnvSchema.safeParse(process.env);

    if (!parsedServer.success || !parsedClient.success) {
      console.error(
        "❌ Invalid environment variables:",
        parsedServer.success ? "" : JSON.stringify(parsedServer.error.format(), null, 2),
        parsedClient.success ? "" : JSON.stringify(parsedClient.error.format(), null, 2)
      );
      throw new Error("Invalid environment variables configuration");
    }
    return { ...parsedServer.data, ...parsedClient.data };
  } else {
    const parsedClient = clientEnvSchema.safeParse({
      NEXT_PUBLIC_SOCKET_URL: process.env.NEXT_PUBLIC_SOCKET_URL,
    });
    if (!parsedClient.success) {
      console.error(
        "❌ Invalid client environment variables:",
        JSON.stringify(parsedClient.error.format(), null, 2)
      );
      throw new Error("Invalid client environment variables configuration");
    }
    return {
      NODE_ENV: (process.env.NODE_ENV || "development") as "development" | "production" | "test",
      NEXT_PUBLIC_SOCKET_URL: parsedClient.data.NEXT_PUBLIC_SOCKET_URL,
    };
  }
};

export const env = getEnv();
export type EnvConfig = ReturnType<typeof getEnv>;
