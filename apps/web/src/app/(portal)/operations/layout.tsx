import { WorkspaceShell } from "@/components/workspace-shell";

export default function Layout({ children }: LayoutProps<"/operations">) {
  return <WorkspaceShell workspace="operations">{children}</WorkspaceShell>;
}
