declare module "express" {
  interface Request {
    query: Record<string, any>;
  }
}

export {};
