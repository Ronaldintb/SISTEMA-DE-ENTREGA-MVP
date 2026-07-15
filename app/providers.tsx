"use client";

import { ClerkProvider, SignIn, useAuth } from "@clerk/nextjs";
import { ptBR } from "@clerk/localizations";
import { ConvexReactClient, Authenticated, Unauthenticated, AuthLoading } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { UsuarioProvider } from "./usuario";

const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider localization={ptBR}>
      <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
        <AuthLoading>
          <p className="p-8 text-center text-neutral-400">Carregando…</p>
        </AuthLoading>
        <Unauthenticated>
          <div className="flex min-h-screen items-center justify-center">
            <SignIn routing="hash" />
          </div>
        </Unauthenticated>
        <Authenticated>
          <UsuarioProvider>{children}</UsuarioProvider>
        </Authenticated>
      </ConvexProviderWithClerk>
    </ClerkProvider>
  );
}
