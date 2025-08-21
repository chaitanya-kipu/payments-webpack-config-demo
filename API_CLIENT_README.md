# KipuPayments API Client

This directory contains the auto-generated TypeScript client for the KipuPayments API, based on the OpenAPI specification.

## Setup

The API client has been generated using `@openapitools/openapi-generator-cli` and is ready to use.

## Usage

### Basic Usage

```typescript
import { kipuPaymentsApi } from './src/api/kipuPaymentsClient';

// The client is pre-configured to use http://localhost:5260
// Use the singleton instance for basic operations
const response = await kipuPaymentsApi.auth.apiAuthLoginPost({
  username: 'user@example.com',
  password: 'password123'
});
```

### Custom Configuration

```typescript
import { KipuPaymentsApiClient } from './src/api/kipuPaymentsClient';

// Create a custom client instance
const client = new KipuPaymentsApiClient('https://api.kipupayments.com');

// Set access token after authentication
const loginResponse = await client.auth.apiAuthLoginPost({
  username: 'user@example.com', 
  password: 'password123'
});

// Extract token from response and set it
if (loginResponse.data.success) {
  const token = loginResponse.data.data.token;
  client.setAccessToken(token);
}

// Now you can make authenticated requests
const accounts = await client.account.apiAccountGetAccountsOfInstanceGet({
  instanceId: 'your-instance-id'
});
```

### Available API Endpoints

The client provides access to all KipuPayments API endpoints through these services:

- `auth` - Authentication operations
- `payment` - Payment processing
- `account` - Account management
- `accountSession` - Account session management
- `confirmationToken` - Confirmation token operations
- `refunds` - Refund processing
- `user` - User management
- `webhook` - Webhook operations

## Regenerating the Client

When the KipuPayments API is updated, you can regenerate the client:

**Download the latest OpenAPI spec and generate the client:**

## Available Scripts

- `npm run api:download` - Download the OpenAPI spec from the running API
- `npm run api:generate` - Generate the TypeScript client from the spec
- `npm run api:clean` - Remove generated files
- `npm run api:regenerate` - Clean and regenerate the client

## File Structure

```
src/api/
├── generated/          # Auto-generated files (do not edit)
│   ├── api.ts         # API classes and interfaces
│   ├── base.ts        # Base API class
│   ├── common.ts      # Common utilities
│   ├── configuration.ts # Configuration interface
│   └── index.ts       # Main exports
├── kipuPaymentsClient.ts # Custom client wrapper
└── README.md          # This file
```

## Important Notes

- **Never edit files in the `generated/` directory** - they will be overwritten
- The client wrapper (`kipuPaymentsClient.ts`) provides a convenient interface over the generated code
- Make sure the KipuPayments API is running on `http://localhost:5260` when downloading the spec
- The generated client uses axios for HTTP requests

## TypeScript Types

All API request/response types are automatically generated and exported from the generated code:

```typescript
import { 
  CreatePaymentCommand, 
  LoginCommand, 
  ApiResponseObject 
} from './src/api/generated';

const paymentData: CreatePaymentCommand = {
  amount: 1000,
  currency: 'USD',
  paymentMethodId: 'pm_1234567890'
};
```

## Error Handling

The client uses axios, so errors follow the standard axios error structure:

```typescript
try {
  const response = await client.payment.apiPaymentCreatePaymentIntentPost(paymentData);
  console.log(response.data);
} catch (error) {
  if (error.response) {
    // Server responded with error status
    console.error('API Error:', error.response.data);
  } else if (error.request) {
    // Request made but no response
    console.error('Network Error:', error.request);
  } else {
    // Other error
    console.error('Error:', error.message);
  }
}
``` 