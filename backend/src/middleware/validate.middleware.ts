import { NextFunction, Request, Response } from 'express';
import { AnyZodObject } from 'zod';

export const validate = (schema: AnyZodObject) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const data = {
      body: req.body,
      params: req.params,
      query: req.query
    };

    const result = schema.safeParse(data);
    if (!result.success) {
      return res.status(400).json({ success: false, errors: result.error.format() });
    }

    next();
  };
};
