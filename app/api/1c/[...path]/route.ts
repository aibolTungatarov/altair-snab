import { handleOnecRequest } from "@/lib/onec/api";

/*
 * Мок OData-интерфейса 1С:Предприятие (SPEC §7.2). Один catch-all обработчик, роутер — в lib/onec/api.ts.
 */

type Context = RouteContext<"/api/1c/[...path]">;

async function handle(request: Request, context: Context) {
  const { path } = await context.params;
  return handleOnecRequest(request, path);
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
