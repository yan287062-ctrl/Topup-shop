declare module 'mmpay-node-sdk' {
  export interface MMPayConfig {
    appId: string;
    publishableKey: string;
    secretKey: string;
    apiBaseUrl: string;
  }

  export class MMPaySDK {
    constructor(config: MMPayConfig);
    pay(params: {
      orderId: string;
      amount: number;
      callbackUrl?: string;
      currency?: string;
      customMessage?: string;
    }): Promise<any>;
    get(params: { orderId: string }): Promise<any>;
    cancel(params: { orderId: string }): Promise<any>;
    listen(payload: string, nonce: string, signature: string): Promise<any>;
    onTxCreate(cb: (tx: any) => void): this;
    onTxSuccess(cb: (tx: any) => void): this;
    onTxFail(cb: (tx: any) => void): this;
    onTxRefund(cb: (tx: any) => void): this;
    onTxCancel(cb: (tx: any) => void): this;
    onTxExpire(cb: (tx: any) => void): this;
    onHeartbeat(cb: (tx: any) => void): this;
    on(event: string, cb: (err: any) => void): this;
  }
}