import { NextRequest, NextResponse } from "next/server";
import * as crypto from "crypto";

// Token encoder class for Grovio-compatible tokens
class TokenEncoder {
  private secretKey: string;

  constructor(secretKey: string = "default_secret_key_2024") {
    this.secretKey = secretKey;
  }

  encodeToken(
    userId: string,
    validitySeconds: number = 3000000,
    payloadKey: string = "g_id"
  ) {
    const currentTime = Math.floor(Date.now() / 1000);
    const payload = {
      [payloadKey]: userId,
      issued_at: currentTime,
      expires_at: currentTime + validitySeconds,
      validity_seconds: validitySeconds,
    };
    const payloadJson = JSON.stringify(payload);
    const signature = crypto
      .createHmac("sha256", this.secretKey)
      .update(payloadJson)
      .digest("hex");
    const tokenData = { payload, signature };
    const tokenJson = JSON.stringify(tokenData);
    const encodedToken = Buffer.from(tokenJson).toString("base64");
    return encodedToken;
  }
}

export default TokenEncoder;
