import { Sidebar, type NavKey } from "@/components/layout/sidebar";

type WorkbenchSidebarProps = {
  active?: NavKey;
  coverageGapText?: string;
  sourceStatusText?: string;
};

export function WorkbenchSidebar(props: WorkbenchSidebarProps) {
  return <Sidebar {...props} />;
}
