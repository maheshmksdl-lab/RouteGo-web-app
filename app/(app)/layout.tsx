import { AppChrome } from "@/components/layout/app-chrome";
import { Preferences } from "@/components/layout/preferences";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <AppChrome>
      <Preferences>{children}</Preferences>
    </AppChrome>
  );
}
