<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdvertisementCampaign;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdvertisementController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = AdvertisementCampaign::orderBy('id', 'desc');

        if ($request->filled('platform')) {
            $query->where('platform', $request->platform);
        }
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        $campaigns = $query->paginate($request->input('per_page', 50));

        return response()->json([
            'success' => true,
            'data' => $campaigns->items(),
            'pagination' => [
                'total' => $campaigns->total(),
                'per_page' => $campaigns->perPage(),
                'current_page' => $campaigns->currentPage(),
                'last_page' => $campaigns->lastPage(),
            ]
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        if (!$request->filled('campaign_name') && $request->filled('title')) {
            $request->merge(['campaign_name' => $request->input('title')]);
        }
        if (!$request->filled('remarks') && $request->filled('notes')) {
            $request->merge(['remarks' => $request->input('notes')]);
        }
        if (!$request->filled('ad_id') && $request->filled('campaign_id')) {
            $request->merge(['ad_id' => $request->input('campaign_id')]);
        }

        $validated = $request->validate([
            'ad_id' => 'nullable|string|max:50|unique:advertisement_campaigns,ad_id',
            'campaign_name' => 'required|string|max:120',
            'vehicle_stock_no' => 'nullable|string|max:60',
            'platform' => 'required|string|max:255',
            'budget' => 'nullable|numeric|min:0',
            'actual_spend' => 'nullable|numeric|min:0',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date',
            're_ad_date' => 'nullable|date',
            'responsible_person' => 'nullable|string|max:120',
            'leads_generated' => 'nullable|integer|min:0',
            'views' => 'nullable|integer|min:0',
            'inquiries' => 'nullable|integer|min:0',
            'calls' => 'nullable|integer|min:0',
            'whatsapp_clicks' => 'nullable|integer|min:0',
            'sold_conversion' => 'nullable|integer|min:0',
            'status' => 'nullable|string|max:30',
            'remarks' => 'nullable|string',
        ]);

        $campaign = AdvertisementCampaign::create($validated);

        return response()->json([
            'success' => true,
            'message' => "Campaign {$campaign->campaign_name} created successfully.",
            'data' => $campaign
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $campaign = AdvertisementCampaign::findOrFail($id);
        if (!$request->filled('campaign_name') && $request->filled('title')) {
            $request->merge(['campaign_name' => $request->input('title')]);
        }
        if (!$request->filled('remarks') && $request->filled('notes')) {
            $request->merge(['remarks' => $request->input('notes')]);
        }
        $validated = $request->validate([
            'campaign_name' => 'sometimes|string|max:120',
            'vehicle_stock_no' => 'nullable|string|max:60',
            'platform' => 'sometimes|string|max:255',
            'budget' => 'nullable|numeric|min:0',
            'actual_spend' => 'nullable|numeric|min:0',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date',
            're_ad_date' => 'nullable|date',
            'responsible_person' => 'nullable|string|max:120',
            'leads_generated' => 'nullable|integer|min:0',
            'views' => 'nullable|integer|min:0',
            'inquiries' => 'nullable|integer|min:0',
            'calls' => 'nullable|integer|min:0',
            'whatsapp_clicks' => 'nullable|integer|min:0',
            'sold_conversion' => 'nullable|integer|min:0',
            'status' => 'nullable|string|max:30',
            'remarks' => 'nullable|string',
        ]);

        $campaign->update($validated);

        return response()->json([
            'success' => true,
            'message' => "Campaign {$campaign->campaign_name} updated successfully.",
            'data' => $campaign
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $campaign = AdvertisementCampaign::findOrFail($id);
        $campaign->delete();

        return response()->json([
            'success' => true,
            'message' => 'Campaign deleted successfully.'
        ]);
    }
}
