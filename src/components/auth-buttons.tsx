import { ManageAccountButton, SignInButton, SignOutButton, SignUpButton } from "@lovable.dev/lovable-auth-js";
import { Link, useRouter } from "@tanstack/react-router";
import { LayoutDashboard, LogOut, Settings2, ShoppingBag, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAccount } from "@/hooks/use-store";
import { lovable } from "@/integrations/lovable-client";

const showError = (error: { message: string }) => toast.error(error.message);

export function SignInControls({ callbackURL = "/account", size = "sm" }: { callbackURL?: string; size?: "sm" | "default" | "lg" }) {
  const router = useRouter();
  const refresh = () => {
    void router.invalidate();
  };
  return (
    <div className="flex items-center gap-2">
      <SignInButton client={lovable.auth} callbackURL={callbackURL} errorCallbackURL="/auth-error" locale="en" onSignedIn={refresh} onError={showError}>
        <Button variant="outline" size={size}>Sign in</Button>
      </SignInButton>
      <SignUpButton client={lovable.auth} callbackURL={callbackURL} errorCallbackURL="/auth-error" locale="en" onSignedIn={refresh} onError={showError}>
        <Button size={size}>Create account</Button>
      </SignUpButton>
    </div>
  );
}

export function AccountMenu() {
  const router = useRouter();
  const { session, account } = useAccount();
  if (!session) return <SignInControls />;
  const user = session.user;
  const label = user.name ?? user.email ?? "My account";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="max-w-44 gap-2">
          {user.image ? (
            <img src={user.image} alt="" className="size-5 shrink-0 rounded-full object-cover" />
          ) : (
            <UserRound className="size-4 shrink-0" />
          )}
          <span className="truncate">{label}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="truncate">{user.email ?? label}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/account"><ShoppingBag /> My purchases</Link>
        </DropdownMenuItem>
        {account?.isAdmin && (
          <DropdownMenuItem asChild>
            <Link to="/admin"><LayoutDashboard /> Admin dashboard</Link>
          </DropdownMenuItem>
        )}
        <ManageAccountButton client={lovable.auth} locale="en" onError={showError}>
          <DropdownMenuItem onSelect={(e) => e.preventDefault()}><Settings2 /> Manage account</DropdownMenuItem>
        </ManageAccountButton>
        <DropdownMenuSeparator />
        <SignOutButton client={lovable.auth} callbackURL="/" onSignedOut={() => { void router.invalidate(); }} onError={showError}>
          <DropdownMenuItem onSelect={(e) => e.preventDefault()}><LogOut /> Sign out</DropdownMenuItem>
        </SignOutButton>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
