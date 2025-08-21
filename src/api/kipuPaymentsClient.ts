import {
  Configuration,
  AccountApi,
  AccountSessionApi,
  AuthApi,
  ConfirmationTokenApi,
  PaymentApi,
  RefundsApi,
  UserApi,
  WebhookApi,
} from './generated';

// API Client Configuration
const createApiConfiguration = (baseURL?: string, accessToken?: string): Configuration => {
  return new Configuration({
    basePath: baseURL || 'http://localhost:5260',
    accessToken: accessToken,
    // Use apiKey instead of accessToken, and format as Bearer token
    apiKey: accessToken ? `Bearer ${accessToken}` : undefined,
    // Add any other configuration options you need
  });
};

// API Client Class
export class KipuPaymentsApiClient {
  private config: Configuration;
  private baseURL?: string;
  private accessToken?: string;

  // API instances
  public auth: AuthApi;
  public payment: PaymentApi;
  public account: AccountApi;
  public accountSession: AccountSessionApi;
  public confirmationToken: ConfirmationTokenApi;
  public refunds: RefundsApi;
  public user: UserApi;
  public webhook: WebhookApi;

  constructor(baseURL?: string, accessToken?: string) {
    this.baseURL = baseURL;
    this.accessToken = accessToken;
    this.config = createApiConfiguration(baseURL, accessToken);

    // Initialize API instances
    this.auth = new AuthApi(this.config);
    this.payment = new PaymentApi(this.config);
    this.account = new AccountApi(this.config);
    this.accountSession = new AccountSessionApi(this.config);
    this.confirmationToken = new ConfirmationTokenApi(this.config);
    this.refunds = new RefundsApi(this.config);
    this.user = new UserApi(this.config);
    this.webhook = new WebhookApi(this.config);
  }

  // Private method to reinitialize all API instances
  private reinitializeApiInstances(): void {
    this.auth = new AuthApi(this.config);
    this.payment = new PaymentApi(this.config);
    this.account = new AccountApi(this.config);
    this.accountSession = new AccountSessionApi(this.config);
    this.confirmationToken = new ConfirmationTokenApi(this.config);
    this.refunds = new RefundsApi(this.config);
    this.user = new UserApi(this.config);
    this.webhook = new WebhookApi(this.config);
  }

  // Method to update the access token
  public setAccessToken(token: string): void {
    this.accessToken = token;
    this.config = createApiConfiguration(this.baseURL, token);
    this.reinitializeApiInstances();
  }

  // Method to update the base URL
  public setBaseURL(baseURL: string): void {
    this.baseURL = baseURL;
    this.config = createApiConfiguration(baseURL, this.accessToken);
    this.reinitializeApiInstances();
  }
}

// Default export - singleton instance
export const kipuPaymentsApi = new KipuPaymentsApiClient();
