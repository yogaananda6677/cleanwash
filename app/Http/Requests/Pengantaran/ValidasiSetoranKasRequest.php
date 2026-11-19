<?php

namespace App\Http\Requests\Pengantaran;

use App\Http\Requests\Concerns\AuthorizesPetugasRequest;
use App\Models\Pengantaran;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class ValidasiSetoranKasRequest extends FormRequest
{
    use AuthorizesPetugasRequest {
        authorize as private authorizesActivePetugas;
    }

    public function authorize(): bool
    {
        if (! $this->authorizesActivePetugas()) {
            return false;
        }

        $routePengantaran = $this->route('pengantaran');
        $pengantaran = $routePengantaran instanceof Pengantaran
            ? $routePengantaran
            : Pengantaran::find($routePengantaran);

        if ($pengantaran !== null) {
            return Gate::forUser($this->user())->allows('validasiSetoranKas', $pengantaran);
        }

        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('catatan_setoran') && is_string($this->input('catatan_setoran'))) {
            $trimmed = trim($this->input('catatan_setoran'));
            $this->merge([
                'catatan_setoran' => $trimmed === '' ? null : $trimmed,
            ]);
        }
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return [
            'catatan_setoran' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
