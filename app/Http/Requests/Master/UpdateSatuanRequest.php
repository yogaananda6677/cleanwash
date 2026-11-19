<?php

namespace App\Http\Requests\Master;

use App\Http\Requests\Concerns\AuthorizesPetugasRequest;
use App\Models\Satuan;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSatuanRequest extends FormRequest
{
    use AuthorizesPetugasRequest;

    protected function prepareForValidation(): void
    {
        $updates = [];

        if (is_string($this->input('kode_satuan'))) {
            $updates['kode_satuan'] = strtolower(trim($this->input('kode_satuan')));
        }

        if (is_string($this->input('nama_satuan'))) {
            $updates['nama_satuan'] = trim($this->input('nama_satuan'));
        }

        if (is_string($this->input('keterangan'))) {
            $updates['keterangan'] = trim($this->input('keterangan'));
        }

        if ($updates !== []) {
            $this->merge($updates);
        }
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        /** @var Satuan|string|int|null $target */
        $target = $this->route('satuan');
        $ignoreId = $target instanceof Satuan ? $target->id_satuan : (int) $target;

        return [
            'kode_satuan' => [
                'required',
                'string',
                'min:2',
                'max:30',
                'regex:/^[a-z0-9_-]+$/',
                Rule::unique('satuan', 'kode_satuan')->ignore($ignoreId, 'id_satuan'),
            ],
            'nama_satuan' => ['required', 'string', 'max:100'],
            'metode_hitung' => ['required', 'string', Rule::in(['JUMLAH', 'BERAT'])],
            'keterangan' => ['nullable', 'string', 'max:255'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'kode_satuan.regex' => 'Kode satuan hanya boleh berisi huruf kecil, angka, tanda minus (-), atau garis bawah (_).',
            'kode_satuan.unique' => 'Kode satuan ini sudah terdaftar.',
        ];
    }
}
