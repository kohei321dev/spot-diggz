// CircleCI の一時トークンで Google Cloud に入るための設定を書き出す。秘密鍵は使わない
import { writeFileSync } from "node:fs";

const [tokenFile, outFile] = process.argv.slice(2);
const env = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} が設定されていません`);
  return value;
};

writeFileSync(tokenFile, env("CIRCLE_OIDC_TOKEN_V3"), { mode: 0o600 });
writeFileSync(
  outFile,
  JSON.stringify({
    type: "external_account",
    audience: `//iam.googleapis.com/${env("GCP_WORKLOAD_IDENTITY_PROVIDER")}`,
    subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
    token_url: "https://sts.googleapis.com/v1/token",
    service_account_impersonation_url: `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${env("GCP_DEPLOY_SERVICE_ACCOUNT")}:generateAccessToken`,
    credential_source: { file: tokenFile },
  }),
  { mode: 0o600 }
);
