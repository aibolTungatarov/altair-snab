import type { NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Все пути, кроме:
     * - _next/static, _next/image — статика и оптимизация изображений
     * - api — эндпоинты обмена авторизуются сами (Basic / X-Exchange-Secret)
     * - файлы изображений и иконок
     */
    "/((?!api/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
