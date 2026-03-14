import type { NextFunction, Request, RequestHandler, Response } from 'express';

type AsyncRequestHandler<TRequest extends Request = Request, TResponse extends Response = Response> = (
  request: TRequest,
  response: TResponse,
  next: NextFunction,
) => Promise<unknown>;

export function asyncHandler<
  TRequest extends Request = Request,
  TResponse extends Response = Response,
>(handler: AsyncRequestHandler<TRequest, TResponse>): RequestHandler {
  return (request, response, next) => {
    void Promise.resolve(handler(request as TRequest, response as TResponse, next)).catch(
      next,
    );
  };
}
