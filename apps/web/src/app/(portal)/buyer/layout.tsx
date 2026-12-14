import { WorkspaceShell } from "@/components/workspace-shell";

export default function Layout({ children }: LayoutProps<"/buyer">) {
  return <WorkspaceShell workspace="buyer">{children}</WorkspaceShell>;
}
