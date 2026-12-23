import { AppChrome } from "@/components/layout/app-chrome";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return <AppChrome>{children}</AppChrome>;
}
