import { WorkspaceShell } from "@/components/workspace-shell";

export default function Layout({ children }: LayoutProps<"/logistics">) {
  return <WorkspaceShell workspace="logistics">{children}</WorkspaceShell>;
}
