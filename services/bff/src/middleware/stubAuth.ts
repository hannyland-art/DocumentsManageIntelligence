import { Request, Response, NextFunction } from "express";
import { DEFAULT_USER_ID } from "../../../../shared/constants";

export function stubAuth(req: Request, _res: Response, next: NextFunction): void {
  req.userId = (req.headers["x-user-id"] as string) || DEFAULT_USER_ID;
  next();
}
