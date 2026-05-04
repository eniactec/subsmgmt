import { Request, Response, NextFunction } from "express";
import { z } from "zod";

export const validateRequest = (schema: z.ZodObject<any>) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
       if (error instanceof z.ZodError) {
         res.status(400).json({
          status: "fail",
          errors: error.issues,
        });
        return;
       }
       next(error);
    }
  };
};
