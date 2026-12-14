import { WorkspaceShell } from "@/components/workspace-shell";

export default function Layout({ children }: LayoutProps<"/fpo">) {
  return <WorkspaceShell workspace="fpo">{children}</WorkspaceShell>;
}
