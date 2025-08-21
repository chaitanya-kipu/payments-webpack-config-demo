interface ApiResponse<T> {
  success: boolean;
  data?: T;
  errorMessage?: string;
  validationErrors?: Array<{ key: string; value: string }>;
  exception?: Error | string;
}

interface FetchOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
}

// Backend validation error format (serialized as camelCase)
type ValidationError = { key: string; value: string };

export class ApiError extends Error {
  public status?: number;
  public validationErrors?: Array<ValidationError>;
  constructor(message: string, status?: number, validationErrors?: Array<ValidationError>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.validationErrors = validationErrors;
  }
}

export async function fetchApi<T>(
  endpoint: string,
  token: string | null,
  options: FetchOptions = {}
): Promise<T | null> {
  try {
    if (!token) {
      throw new ApiError('Authentication token not available');
    }

    const response = await fetch(`${import.meta.env.VITE_REACT_APP_API_URL}${endpoint}`, {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });

    const apiResponse: ApiResponse<T> = await response.json();
    if (!apiResponse.success) {
      if (apiResponse.validationErrors) {
        throw new ApiError('Validation error', response.status, apiResponse.validationErrors);
      }
      throw new ApiError(apiResponse.errorMessage || 'An error occurred', response.status);
    }

    // If the response does not contain data, return null, this is useful for endpoints that do not return data
    return apiResponse.data || null;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(error instanceof Error ? error.message : 'An unexpected error occurred');
  }
}
