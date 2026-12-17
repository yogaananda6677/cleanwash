<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Models\AuditLog;
use App\Models\StaffInvitation;
use App\Models\Transaksi;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Throwable;

class SystemHealthService
{
    /**
     * Collect privacy-safe system health, database, storage, account governance, and audit telemetry.
     *
     * @return array<string, mixed>
     */
    public function getSnapshot(): array
    {
        $now = now('Asia/Jakarta');

        // 1. Database Connectivity & Latency
        $dbConnected = false;
        $dbLatencyMs = 0.0;
        $dbVersion = 'unknown';

        try {
            $start = microtime(true);
            $versionRow = DB::selectOne('SELECT VERSION() as version');
            $dbLatencyMs = round((microtime(true) - $start) * 1000, 2);
            $dbVersion = (string) ($versionRow->version ?? 'unknown');
            $dbConnected = true;
        } catch (Throwable) {
            $dbConnected = false;
        }

        // 2. Cache Check
        $cacheOk = false;
        try {
            $probeKey = 'cleanwash_health_probe';
            Cache::put($probeKey, 'ok', 10);
            $cacheOk = Cache::get($probeKey) === 'ok';
        } catch (Throwable) {
            $cacheOk = false;
        }

        // 3. Storage & Disk Health
        $storagePath = storage_path();
        $storageWritable = is_writable($storagePath);
        $freeBytes = @disk_free_space($storagePath);
        $totalBytes = @disk_total_space($storagePath);
        $freeMb = is_numeric($freeBytes) ? round($freeBytes / 1048576, 1) : 0.0;
        $totalMb = is_numeric($totalBytes) ? round($totalBytes / 1048576, 1) : 0.0;
        $usedPercent = $totalMb > 0 ? round((($totalMb - $freeMb) / $totalMb) * 100, 1) : 0.0;

        // 4. Table Counts (Aggregate only — zero PII)
        $pendingJobs = Schema::hasTable('jobs') ? DB::table('jobs')->count() : 0;
        $failedJobs = Schema::hasTable('failed_jobs') ? DB::table('failed_jobs')->count() : 0;

        $tableCounts = [
            'users' => User::count(),
            'transaksi' => Transaksi::count(),
            'audit_logs' => AuditLog::count(),
            'staff_invitations' => StaffInvitation::count(),
            'pending_jobs' => $pendingJobs,
            'failed_jobs' => $failedJobs,
        ];

        // 5. Account Governance Summary
        $roleCounts = User::query()
            ->selectRaw('role, COUNT(*) as total, SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_count')
            ->groupBy('role')
            ->get()
            ->keyBy(fn (User $row): string => $row->role instanceof UserRole ? $row->role->value : (string) $row->role);

        $byRole = [];
        foreach (UserRole::values() as $roleValue) {
            $row = $roleCounts->get($roleValue);
            $byRole[$roleValue] = [
                'total' => (int) ($row?->getAttribute('total') ?? 0),
                'active' => (int) ($row?->getAttribute('active_count') ?? 0),
            ];
        }

        $pendingInvitations = StaffInvitation::where('status', 'MENUNGGU_AKTIVASI')
            ->where('expires_at', '>', $now)
            ->count();
        $expiredInvitations = StaffInvitation::where('status', 'MENUNGGU_AKTIVASI')
            ->where('expires_at', '<=', $now)
            ->orWhere('status', 'KEDALUWARSA')
            ->count();

        // 6. Audit Activity Volume (Zero PII)
        $since24h = $now->copy()->subHours(24);
        $since7d = $now->copy()->subDays(7);

        $last24hTotal = AuditLog::where('created_at', '>=', $since24h)->count();
        $last7dTotal = AuditLog::where('created_at', '>=', $since7d)->count();

        $topActions24h = AuditLog::query()
            ->selectRaw('action, COUNT(*) as total')
            ->where('created_at', '>=', $since24h)
            ->groupBy('action')
            ->orderByDesc('total')
            ->limit(6)
            ->get()
            ->map(fn (AuditLog $row): array => [
                'action' => (string) $row->action,
                'total' => (int) $row->getAttribute('total'),
            ])
            ->all();

        $overallStatus = ($dbConnected && $storageWritable && $cacheOk && $failedJobs === 0)
            ? 'HEALTHY'
            : 'DEGRADED';

        return [
            'status' => $overallStatus,
            'checked_at' => $now->toISOString(),
            'database' => [
                'connected' => $dbConnected,
                'latency_ms' => $dbLatencyMs,
                'version' => $dbVersion,
                'connection' => (string) config('database.default'),
            ],
            'runtime' => [
                'php_version' => PHP_VERSION,
                'laravel_version' => app()->version(),
                'app_env' => (string) config('app.env'),
                'app_debug' => (bool) config('app.debug'),
                'timezone' => (string) config('app.timezone'),
                'cache_driver' => (string) config('cache.default'),
                'cache_ok' => $cacheOk,
                'queue_connection' => (string) config('queue.default'),
            ],
            'storage' => [
                'writable' => $storageWritable,
                'free_space_mb' => $freeMb,
                'total_space_mb' => $totalMb,
                'used_percent' => $usedPercent,
            ],
            'table_counts' => $tableCounts,
            'accounts' => [
                'total' => User::count(),
                'active' => User::where('is_active', true)->count(),
                'inactive' => User::where('is_active', false)->count(),
                'pending_invitations' => $pendingInvitations,
                'expired_invitations' => $expiredInvitations,
                'by_role' => $byRole,
            ],
            'audit_activity' => [
                'last_24h_total' => $last24hTotal,
                'last_7d_total' => $last7dTotal,
                'top_actions_24h' => $topActions24h,
            ],
        ];
    }
}
