'use client'

interface ShadeOption {
  value: string
  label: string
  description: string
  color: string
}

const DENTAL_SHADES: ShadeOption[] = [
  { value: 'Veneer', label: 'Veneer (Porselen)', description: 'Premium porselen kaplama görünümü', color: '#FFFAFA' },
  { value: 'Natural', label: 'Natural (Doğal)', description: 'Doğal beyazlatma efekti', color: '#F8F8FF' },
  { value: 'Whitening', label: 'Whitening (Beyazlatma)', description: 'Profesyonel beyazlatma sonucu', color: '#F0F8FF' },
]

interface DentalShadeSelectorProps {
  selectedShade: string
  onShadeChange: (shade: string) => void
  disabled?: boolean
}

export default function DentalShadeSelector({ 
  selectedShade, 
  onShadeChange,
  disabled = false 
}: DentalShadeSelectorProps) {
  return (
    <div className="space-y-6">
      {/* Premium Stil Seçimi */}
      <div>
        <label className="block text-sm font-medium text-gray-200 mb-3">
          Diş Tedavi Türünü Seçin
        </label>
        
        {/* Görsel Seçici */}
        <div className="grid grid-cols-1 gap-3 mb-4">
          {DENTAL_SHADES.map((shade) => (
            <button
              key={shade.value}
              type="button"
              onClick={() => onShadeChange(shade.value)}
              disabled={disabled}
              className={`
                relative p-4 rounded-lg border-2 transition-all duration-200 text-left
                ${selectedShade === shade.value 
                  ? 'border-amber-500 ring-2 ring-amber-500/20 shadow-lg bg-neutral-800' 
                  : 'border-neutral-700 hover:border-neutral-600 bg-neutral-900'
                }
                ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:shadow-md'}
              `}
            >
              <div className="flex items-center gap-4">
                {/* Renk Örneği */}
                <div 
                  className="w-12 h-12 rounded-lg border border-neutral-600 flex-shrink-0"
                  style={{ backgroundColor: shade.color }}
                />
                
                {/* Tedavi Bilgisi */}
                <div className="flex-1">
                  <div className="font-semibold text-lg text-white">
                    {shade.label}
                  </div>
                  <div className="text-sm text-gray-400 mt-1">
                    {shade.description}
                  </div>
                </div>
                
                {/* Seçili İşareti */}
                {selectedShade === shade.value && (
                  <div className="flex-shrink-0">
                    <div className="bg-amber-500 text-black rounded-full p-2">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Seçilen Tedavi Bilgisi */}
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
        <div className="flex items-center gap-3">
          <div 
            className="w-8 h-8 rounded border border-amber-500/50"
            style={{ 
              backgroundColor: DENTAL_SHADES.find(s => s.value === selectedShade)?.color || '#FFFFFF' 
            }}
          />
          <div>
            <div className="font-medium text-amber-400">
              Seçilen: {DENTAL_SHADES.find(s => s.value === selectedShade)?.label}
            </div>
            <div className="text-sm text-gray-300">
              {DENTAL_SHADES.find(s => s.value === selectedShade)?.description}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}