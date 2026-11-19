<?php

namespace App\Http\Requests\Pengantaran;

use App\Http\Requests\Concerns\AuthorizesPengantarRequest;
use App\Models\ItemPengantaran;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class TerimaCodRequest extends FormRequest
{
    use AuthorizesPengantarRequest {
        authorize as private authorizesActivePengantar;
    }

    public function authorize(): bool
    {
        if (! $this->authorizesActivePengantar()) {
            return false;
        }

        $routeItem = $this->route('item');
        $item = $routeItem instanceof ItemPengantaran
            ? $routeItem->loadMissing('pengantaran')
            : ItemPengantaran::with('pengantaran')->find($routeItem);

        if ($item !== null && $item->pengantaran !== null) {
            return Gate::forUser($this->user())->allows('terimaCod', $item->pengantaran);
        }

        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('nominal_tunai_diterima') && is_string($this->input('nominal_tunai_diterima'))) {
            $this->merge([
                'nominal_tunai_diterima' => trim($this->input('nominal_tunai_diterima')),
            ]);
        }
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return [
            'nominal_tunai_diterima' => ['required', 'numeric', 'min:0'],
        ];
    }
}
