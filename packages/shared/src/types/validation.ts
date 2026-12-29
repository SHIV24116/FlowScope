import type { ValidationCode } from "../constants/validation-codes.js";

export interface ValidationError {
  code: ValidationCode;
  message: string;
  nodeId?: string;
  edgeId?: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}
