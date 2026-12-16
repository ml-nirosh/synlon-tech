// Custom AppError class for returning clean HTTP status codes and error codes
// (e.g., 400 validation errors, 404 not found, 409 stock conflicts).

export class AppError extends Error {
    public readonly statusCode: number;
    public readonly code: string;

    constructor(statusCode: number, message: string, code = "APP_ERROR") {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        Object.setPrototypeOf(this, AppError.prototype);
    }
}