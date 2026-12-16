<?php

namespace App\Http\Controllers\Api\V1\Buyer;

use App\Models\BuyerProfile;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** W3 & W4 · Buyer business details, GST certificate upload, and receiving contact. */
class ProfileController extends BuyerController
{
    public function show(Request $request): JsonResponse
    {
        return ApiResponse::ok($this->present($this->buyer($request)));
    }

    public function update(Request $request): JsonResponse
    {
        $buyer = $this->buyer($request);

        $merged = [];
        if ($request->has('gstin')) {
            $merged['gstin'] = $request->filled('gstin') ? strtoupper(trim((string) $request->input('gstin'))) : null;
        }
        if ($request->has('pan')) {
            $merged['pan'] = $request->filled('pan') ? strtoupper(trim((string) $request->input('pan'))) : null;
        }
        if ($request->has('monthly_volume_kg')) {
            $rawVol = preg_replace('/[,\s]+/', '', (string) $request->input('monthly_volume_kg', ''));
            $merged['monthly_volume_kg'] = $rawVol === '' ? null : (is_numeric($rawVol) ? (int) $rawVol : $rawVol);
        }
        if ($merged !== []) {
            $request->merge($merged);
        }

        $data = $request->validate([
            'business_name' => ['sometimes', 'required', 'string', 'min:2', 'max:180'],
            'business_type' => ['sometimes', 'required', 'in:wholesaler,retailer,restaurant,processor,exporter,institution'],
            'gstin' => ['nullable', 'string', 'regex:/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/'],
            'pan' => ['nullable', 'string', 'regex:/^[A-Z]{5}[0-9]{4}[A-Z]$/'],
            'monthly_volume_kg' => ['nullable', 'integer', 'min:0', 'max:100000000'],
            'receiving_contact' => ['nullable', 'string', 'max:180'],
        ], [
            'gstin.regex' => 'Enter a valid 15-character GSTIN (e.g. 27AACCF4821K1Z5).',
            'pan.regex' => 'Enter a valid 10-character PAN (e.g. AACCF4821K).',
        ]);

        $updates = [];
        if (array_key_exists('business_name', $data)) {
            $updates['business_name'] = trim($data['business_name']);
        }
        if (array_key_exists('business_type', $data)) {
            $updates['business_type'] = $data['business_type'];
        }
        if (array_key_exists('gstin', $data)) {
            $updates['gstin'] = $data['gstin'];
        }
        if (array_key_exists('pan', $data)) {
            $updates['pan'] = $data['pan'];
        }
        if (array_key_exists('monthly_volume_kg', $data)) {
            $updates['monthly_volume_kg'] = $data['monthly_volume_kg'];
        }
        if (array_key_exists('receiving_contact', $data)) {
            $contact = $data['receiving_contact'] !== null ? trim($data['receiving_contact']) : '';
            $updates['receiving_contact'] = $contact === '' ? null : $contact;
        }

        if ($updates !== []) {
            $buyer->update($updates);
        }

        return ApiResponse::ok($this->present($buyer->fresh()), 'Business details saved.');
    }

    public function uploadCertificate(Request $request): JsonResponse
    {
        $buyer = $this->buyer($request);

        $data = $request->validate([
            'file' => ['required', 'file', 'mimes:pdf,png,jpg,jpeg', 'max:5120'],
        ]);

        $file = $data['file'];
        $path = $file->store("buyer-certificates/{$buyer->id}", 'local');

        $buyer->update([
            'gst_certificate_name' => $file->getClientOriginalName(),
            'gst_certificate_size' => (int) $file->getSize(),
            'gst_certificate_path' => $path,
        ]);

        return ApiResponse::ok($this->present($buyer->fresh()), 'GST certificate uploaded.');
    }

    /** @return array<string, mixed> */
    private function present(BuyerProfile $buyer): array
    {
        return [
            'business_name' => $buyer->business_name,
            'business_type' => $buyer->business_type,
            'gstin' => $buyer->gstin,
            'pan' => $buyer->pan,
            'monthly_volume_kg' => $buyer->monthly_volume_kg,
            'gst_certificate_name' => $buyer->gst_certificate_name,
            'gst_certificate_size' => $buyer->gst_certificate_size,
            'verification_status' => $buyer->verification_status,
            'receiving_contact' => $buyer->receiving_contact,
            'address' => $buyer->address,
        ];
    }
}
