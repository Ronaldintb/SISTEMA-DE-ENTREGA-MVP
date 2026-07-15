// Integração Clerk ↔ Convex: o Convex valida os JWTs emitidos pelo Clerk
// (template "convex") vindos deste domínio.
export default {
  providers: [
    {
      domain: "https://central-krill-8.clerk.accounts.dev",
      applicationID: "convex",
    },
  ],
};
