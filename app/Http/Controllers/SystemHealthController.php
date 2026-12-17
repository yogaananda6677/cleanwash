<?php

namespace App\Http\Controllers;

use App\Services\SystemHealthService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SystemHealthController extends Controller
{
    public function __construct(
        private readonly SystemHealthService $systemHealthService
    ) {}

    public function index(Request $request): Response
    {
        $this->authorize('system.health');

        return Inertia::render('Sistem/Kesehatan', [
            'health' => $this->systemHealthService->getSnapshot(),
        ]);
    }
}
