import { createFileRoute, Outlet } from "@tanstack/react-router";
export const Route = createFileRoute("/dashboard/budgets")({ component: () => <Outlet /> });
