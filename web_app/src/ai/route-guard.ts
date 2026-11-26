import { sessionFromRequest, tokenFromRequest } from '@/auth/access-control';
import { GUEST_USERNAME } from '@/auth/service';
import { getDatabase } from '@/db/client';
import type { DatabaseLike } from '@/db/schema';

const WINDOW_MS = 10 * 60 * 1000;
const GUEST_MAX_REQUESTS = 20;
const USER_MAX_REQUESTS = 80;

const bucket = new Map<string, { count: number; startedAt: number }>();

function consumeAiQuota(key: string, maxRequests: number, now = Date.now()): boolean {
  const current = bucket.get(key);
  if (!current || now - current.startedAt >= WINDOW_MS) {
    bucket.set(key, { count: 1, startedAt: now });
    return true;
  }
  if (current.count >= maxRequests) return false;
  current.count += 1;
  return true;
}

function clientIdentifier(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const realIp = request.headers.get('x-real-ip')?.trim();
  return forwarded || realIp || 'local-guest';
}

export function resetGuestAiRateLimitForTests(): void {
  bucket.clear();
}

/**
 * Allows immediate Guest AI usage without login while enforcing sliding-window throttling,
 * and enforces full session/terms/password checks whenever a signed-in account cookie is present.
 */
export function guardAiRouteRequest(request: Request, db: DatabaseLike = getDatabase()): Response | null {
  const token = tokenFromRequest(request);
  const session = token ? sessionFromRequest(request, db) : null;

  if (token && !session) {
    return new Response(JSON.stringify({ success: false, error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (session) {
    if (!session.termsAccepted) {
      return new Response(JSON.stringify({ success: false, error: 'Cần xác nhận điều khoản sử dụng hiện hành.' }), {
        status: 428,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (session.mustChangePassword) {
      return new Response(JSON.stringify({ success: false, error: 'Cần đổi mật khẩu trước khi tiếp tục.' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (session.username !== GUEST_USERNAME) {
      if (!consumeAiQuota(`user:${session.id}`, USER_MAX_REQUESTS)) {
        return new Response(JSON.stringify({ error: 'Tài khoản đã vượt giới hạn tần suất gọi AI tạm thời. Vui lòng thử lại sau ít phút.' }), {
          status: 429,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return null;
    }
  }

  const guestKey = `guest:${clientIdentifier(request)}`;
  if (!consumeAiQuota(guestKey, GUEST_MAX_REQUESTS)) {
    return new Response(JSON.stringify({
      error: 'Phiên Khách đã vượt giới hạn gọi AI tạm thời (20 lượt / 10 phút). Vui lòng thử lại sau ít phút hoặc đăng nhập tài khoản.',
    }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return null;
}
