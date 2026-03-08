import { Link, useLocation } from "wouter";
import { LayoutDashboard, FileCode2, FlaskConical, Workflow, ArrowRightLeft, BarChart3, Settings2 } from "lucide-react";
import gyanxLogo from "@assets/image_1772997081797.png";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  SidebarRail,
} from "@/components/ui/sidebar";

const navItems = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/compare", label: "Compare", icon: FileCode2 },
  { path: "/test-cases", label: "Test Cases", icon: FlaskConical },
  { path: "/simulation", label: "E2E Simulation", icon: Workflow },
  { path: "/migration", label: "Migration Test", icon: ArrowRightLeft },
  { path: "/analytics", label: "Analytics", icon: BarChart3 },
  { path: "/settings", label: "Settings", icon: Settings2 },
];

export function AppSidebar() {
  const [location] = useLocation();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-2.5 px-2 py-1.5 group-data-[collapsible=icon]:justify-center">
          <img
            src={gyanxLogo}
            alt="GyanX.AI"
            className="h-7 object-contain flex-shrink-0 group-data-[collapsible=icon]:hidden"
            data-testid="img-brand-logo"
          />
          <span className="text-[10px] text-muted-foreground leading-tight whitespace-nowrap group-data-[collapsible=icon]:hidden" data-testid="text-app-title">Integration Test Tool</span>
          <div className="hidden group-data-[collapsible=icon]:flex items-center justify-center w-8 h-8 rounded-md bg-primary/10 flex-shrink-0">
            <span className="text-sm font-black text-primary tracking-tighter leading-none">Gx</span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Tools</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const isActive = location === item.path;
                return (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={item.label}
                    >
                      <Link href={item.path} data-testid={`nav-${item.label.toLowerCase().replace(/\s/g, "-")}`}>
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <div className="px-2 py-1.5 group-data-[collapsible=icon]:hidden">
          <p className="text-[10px] text-muted-foreground">Powered by GyanX.AI</p>
        </div>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
