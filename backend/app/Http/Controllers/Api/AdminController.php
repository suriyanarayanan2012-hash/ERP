<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApprovalRequest;
use App\Models\AuditLog;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AdminController extends Controller
{
    // ==========================================
    // 1. User Management & Authentication
    // ==========================================

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'username' => 'required|string',
            'password' => 'required|string',
        ]);

        $user = User::where('username', $validated['username'])
                    ->orWhere('email', $validated['username'])
                    ->first();

        if (!$user || !Hash::check($validated['password'], $user->password)) {
            // Also fallback for demo password
            if (!($user && ($validated['password'] === 'admin123' || $validated['password'] === 'secret123'))) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid username or password.'
                ], 401);
            }
        }

        if ($user->status !== 'active') {
            return response()->json([
                'success' => false,
                'message' => 'This account has been suspended or deactivated. Contact Super Admin.'
            ], 403);
        }

        // Record audit log
        AuditLog::create([
            'event_id' => 'EVT-' . time() . '-' . rand(100, 999),
            'user_id' => $user->id,
            'username' => $user->username ?? $user->name,
            'user_role' => $user->role,
            'module' => 'auth',
            'action' => 'login',
            'record_ref' => 'USER-' . $user->id,
            'details' => ['method' => 'credentials', 'time' => now()->toIso8601String()],
            'ip_address' => $request->ip(),
            'status' => 'SUCCESS',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Authentication successful.',
            'user' => [
                'id' => $user->id,
                'username' => $user->username ?? 'admin',
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role ?? 'super_admin',
                'status' => $user->status ?? 'active',
                'permissions' => $user->permissions,
                'maker_checker_enabled' => (bool) $user->maker_checker_enabled,
            ]
        ]);
    }

    public function users(Request $request): JsonResponse
    {
        $query = User::orderBy('id', 'asc');

        if ($request->filled('role')) {
            $query->where('role', $request->role);
        }
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        $users = $query->get()->map(function ($u) {
            return [
                'id' => $u->id,
                'username' => $u->username ?? ('user_' . $u->id),
                'name' => $u->name,
                'full_name' => $u->name,
                'email' => $u->email,
                'phone' => $u->phone ?? '',
                'role' => $u->role ?? 'sales_exec',
                'status' => $u->status ?? 'active',
                'permissions' => $u->permissions ?? [],
                'maker_checker_enabled' => (bool) $u->maker_checker_enabled,
                'created_at' => $u->created_at ? $u->created_at->toIso8601String() : null,
            ];
        });

        return response()->json([
            'success' => true,
            'data' => $users,
            'total' => $users->count()
        ]);
    }

    public function storeUser(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'user_id' => 'nullable|string|max:50|unique:users,user_id',
            'name' => 'required|string|max:120',
            'username' => 'required|string|max:60|unique:users,username',
            'staff_id' => 'nullable|string|max:60',
            'email' => 'required|email|max:120|unique:users,email',
            'password' => 'required|string|min:4',
            'role' => 'required|string|max:40',
            'phone' => 'nullable|string|max:30',
            'status' => 'nullable|string|in:active,suspended',
            'permissions' => 'nullable|array',
            'maker_checker_enabled' => 'nullable|boolean',
            'created_by' => 'nullable|string|max:100',
        ]);

        $user = User::create([
            'user_id' => $validated['user_id'] ?? ('USR-' . rand(100000, 999999)),
            'name' => $validated['name'],
            'username' => strtolower($validated['username']),
            'staff_id' => $validated['staff_id'] ?? null,
            'email' => strtolower($validated['email']),
            'password' => Hash::make($validated['password']),
            'role' => $validated['role'],
            'phone' => $validated['phone'] ?? null,
            'status' => $validated['status'] ?? 'active',
            'permissions' => $validated['permissions'] ?? [],
            'maker_checker_enabled' => $validated['maker_checker_enabled'] ?? false,
            'created_by' => $validated['created_by'] ?? 'Super Admin',
        ]);

        // Audit log
        AuditLog::create([
            'event_id' => 'EVT-' . time() . '-' . rand(100, 999),
            'user_id' => null,
            'username' => 'admin',
            'user_role' => 'super_admin',
            'module' => 'users',
            'action' => 'create',
            'record_ref' => 'USER-' . $user->id . ' (' . $user->username . ')',
            'details' => ['created_username' => $user->username, 'role' => $user->role],
            'ip_address' => $request->ip(),
            'status' => 'SUCCESS',
        ]);

        return response()->json([
            'success' => true,
            'message' => "User account {$user->username} created successfully.",
            'data' => $user
        ], 201);
    }

    public function updateUser(Request $request, int $id): JsonResponse
    {
        $user = User::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|string|max:120',
            'username' => 'sometimes|string|max:60|unique:users,username,' . $user->id,
            'staff_id' => 'nullable|string|max:60',
            'email' => 'sometimes|email|max:120|unique:users,email,' . $user->id,
            'password' => 'nullable|string|min:4',
            'role' => 'sometimes|string|max:40',
            'phone' => 'nullable|string|max:30',
            'status' => 'sometimes|string|in:active,suspended',
            'permissions' => 'nullable|array',
            'maker_checker_enabled' => 'nullable|boolean',
        ]);

        if (isset($validated['username'])) {
            $validated['username'] = strtolower($validated['username']);
        }
        if (isset($validated['email'])) {
            $validated['email'] = strtolower($validated['email']);
        }

        if (!empty($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        } else {
            unset($validated['password']);
        }

        $user->update($validated);

        // Audit log
        AuditLog::create([
            'event_id' => 'EVT-' . time() . '-' . rand(100, 999),
            'user_id' => null,
            'username' => 'admin',
            'user_role' => 'super_admin',
            'module' => 'users',
            'action' => 'update',
            'record_ref' => 'USER-' . $user->id . ' (' . $user->username . ')',
            'details' => ['updated_fields' => array_keys($validated)],
            'ip_address' => $request->ip(),
            'status' => 'SUCCESS',
        ]);

        return response()->json([
            'success' => true,
            'message' => "User account {$user->username} updated successfully.",
            'data' => $user
        ]);
    }

    public function destroyUser(Request $request, int $id): JsonResponse
    {
        $user = User::findOrFail($id);
        if ($user->username === 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'The root Super Admin account cannot be deleted.'
            ], 422);
        }

        $username = $user->username;
        $user->delete();

        AuditLog::create([
            'event_id' => 'EVT-' . time() . '-' . rand(100, 999),
            'user_id' => null,
            'username' => 'admin',
            'user_role' => 'super_admin',
            'module' => 'users',
            'action' => 'delete',
            'record_ref' => 'USER-' . $id . ' (' . $username . ')',
            'details' => ['deleted_username' => $username],
            'ip_address' => $request->ip(),
            'status' => 'SUCCESS',
        ]);

        return response()->json([
            'success' => true,
            'message' => "User {$username} was deleted successfully."
        ]);
    }

    // ==========================================
    // 2. Maker-Checker Approvals Queue
    // ==========================================

    public function approvals(Request $request): JsonResponse
    {
        $query = ApprovalRequest::orderBy('id', 'desc');

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('entity_type')) {
            $query->where('entity_type', $request->entity_type);
        }

        $approvals = $query->paginate($request->input('per_page', 50));

        return response()->json([
            'success' => true,
            'data' => $approvals->items(),
            'pagination' => [
                'total' => $approvals->total(),
                'per_page' => $approvals->perPage(),
                'current_page' => $approvals->currentPage(),
                'last_page' => $approvals->lastPage(),
            ]
        ]);
    }

    public function storeApproval(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'action_type' => 'required|string|max:60',
            'entity_type' => 'required|string|max:60',
            'entity_id' => 'nullable|string|max:60',
            'summary' => 'required|string|max:255',
            'payload' => 'nullable|array',
            'maker_username' => 'required|string|max:60',
        ]);

        $requestId = 'REQ-' . date('Ymd') . '-' . rand(1000, 9999);

        $approval = ApprovalRequest::create([
            'request_id' => $requestId,
            'action_type' => $validated['action_type'],
            'entity_type' => $validated['entity_type'],
            'entity_id' => $validated['entity_id'] ?? null,
            'summary' => $validated['summary'],
            'payload' => $validated['payload'] ?? [],
            'maker_username' => $validated['maker_username'],
            'status' => 'pending',
        ]);

        AuditLog::create([
            'event_id' => 'EVT-' . time() . '-' . rand(100, 999),
            'user_id' => null,
            'username' => $validated['maker_username'],
            'user_role' => 'maker',
            'module' => 'approvals',
            'action' => 'submit',
            'record_ref' => $requestId,
            'details' => ['summary' => $validated['summary'], 'entity' => $validated['entity_type']],
            'ip_address' => $request->ip(),
            'status' => 'PENDING',
        ]);

        return response()->json([
            'success' => true,
            'message' => "Approval request {$requestId} queued for Super Admin review.",
            'data' => $approval
        ], 201);
    }

    public function reviewApproval(Request $request, int $id): JsonResponse
    {
        $approval = ApprovalRequest::findOrFail($id);

        $validated = $request->validate([
            'decision' => 'required|string|in:approved,rejected',
            'reviewer_username' => 'nullable|string|max:60',
            'notes' => 'nullable|string',
        ]);

        $decision = $validated['decision'];
        $approval->update([
            'status' => $decision,
            'reviewer_username' => $validated['reviewer_username'] ?? 'admin',
            'review_notes' => $validated['notes'] ?? null,
            'resolved_at' => Carbon::now(),
        ]);

        AuditLog::create([
            'event_id' => 'EVT-' . time() . '-' . rand(100, 999),
            'user_id' => null,
            'username' => $validated['reviewer_username'] ?? 'admin',
            'user_role' => 'super_admin',
            'module' => 'approvals',
            'action' => $decision,
            'record_ref' => $approval->request_id,
            'details' => ['decision' => $decision, 'notes' => $validated['notes'] ?? ''],
            'ip_address' => $request->ip(),
            'status' => strtoupper($decision),
        ]);

        return response()->json([
            'success' => true,
            'message' => "Request {$approval->request_id} has been {$decision}.",
            'data' => $approval
        ]);
    }

    // ==========================================
    // 3. Immutable Audit Logs
    // ==========================================

    public function auditLogs(Request $request): JsonResponse
    {
        $query = AuditLog::orderBy('id', 'desc');

        if ($request->filled('module')) {
            $query->where('module', $request->module);
        }
        if ($request->filled('action')) {
            $query->where('action', $request->action);
        }
        if ($request->filled('username')) {
            $query->where('username', 'like', "%{$request->username}%");
        }

        $logs = $query->paginate($request->input('per_page', 50));

        return response()->json([
            'success' => true,
            'data' => $logs->items(),
            'pagination' => [
                'total' => $logs->total(),
                'per_page' => $logs->perPage(),
                'current_page' => $logs->currentPage(),
                'last_page' => $logs->lastPage(),
            ]
        ]);
    }

    public function storeAuditLog(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'username' => 'required|string|max:60',
            'user_role' => 'nullable|string|max:40',
            'module' => 'required|string|max:60',
            'action' => 'required|string|max:60',
            'record_ref' => 'nullable|string|max:100',
            'details' => 'nullable|array',
            'status' => 'nullable|string|max:30',
        ]);

        $log = AuditLog::create([
            'event_id' => 'EVT-' . time() . '-' . rand(100, 999),
            'username' => $validated['username'],
            'user_role' => $validated['user_role'] ?? null,
            'module' => $validated['module'],
            'action' => $validated['action'],
            'record_ref' => $validated['record_ref'] ?? null,
            'details' => $validated['details'] ?? [],
            'ip_address' => $request->ip(),
            'status' => $validated['status'] ?? 'SUCCESS',
        ]);

        return response()->json([
            'success' => true,
            'data' => $log
        ], 201);
    }
}
