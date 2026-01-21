'use client'

import { useSession } from 'next-auth/react'
import { redirect } from 'next/navigation'
import { useState, useEffect } from 'react'

interface Package {
  name: string
  credits: number
  price: string
  price_per_credit: string
  description: string
  features: string[]
  popular: boolean
  savings: string | null
}

export default function Credits() {
  const { data: session, status } = useSession()
  const [packages, setPackages] = useState<Package[]>([])
  const [loading, setLoading] = useState(true)
  const [purchaseLoading, setPurchaseLoading] = useState<string | null>(null)
  const [purchaseMessage, setPurchaseMessage] = useState<string | null>(null)

  useEffect(() => {
    fetchPackages()
  }, [])

  const fetchPackages = async () => {
    try {
      const response = await fetch('http://localhost:8001/credits/packages')
      const data = await response.json()
      setPackages(data.packages)
    } catch (error) {
      console.error('Failed to fetch packages:', error)
      // Fallback to static packages if API fails
      setPackages([
        {
          name: 'Starter',
          credits: 10,
          price: '$9.99',
          price_per_credit: '$1.00',
          description: 'Perfect for trying out our service',
          features: ['10 smile makeovers', 'Basic AI processing', 'Standard support'],
          popular: false,
          savings: null
        },
        {
          name: 'Pro',
          credits: 25,
          price: '$19.99',
          price_per_credit: '$0.80',
          description: 'Great value for regular users',
          features: ['25 smile makeovers', 'Advanced AI processing', 'Priority support', '20% savings vs Starter'],
          popular: true,
          savings: '20%'
        },
        {
          name: 'Elite',
          credits: 50,
          price: '$34.99',
          price_per_credit: '$0.70',
          description: 'Best value for power users',
          features: ['50 smile makeovers', 'Premium AI processing', 'VIP support', '30% savings vs Starter'],
          popular: false,
          savings: '30%'
        }
      ])
    } finally {
      setLoading(false)
    }
  }

  const handlePurchase = async (pkg: Package) => {
    if (!session) return

    setPurchaseLoading(pkg.name)
    setPurchaseMessage(null)

    try {
      const response = await fetch('http://localhost:8001/credits/purchase-attempt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.accessToken}`
        },
        body: JSON.stringify({
          package_name: pkg.name,
          credits: pkg.credits,
          price: pkg.price
        })
      })

      const data = await response.json()

      if (response.ok) {
        setPurchaseMessage(`✅ ${data.message}`)
      } else {
        setPurchaseMessage(`❌ ${data.detail || 'Purchase attempt failed'}`)
      }
    } catch (error) {
      console.error('Purchase attempt failed:', error)
      setPurchaseMessage('❌ Network error. Please try again.')
    } finally {
      setPurchaseLoading(null)
      // Clear message after 5 seconds
      setTimeout(() => setPurchaseMessage(null), 5000)
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!session) {
    redirect('/auth/signin')
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Choose Your Credit Package
        </h1>
        <p className="text-xl text-gray-600 mb-6">
          Select the perfect package for your smile makeover needs
        </p>

        {purchaseMessage && (
          <div className="max-w-md mx-auto mb-6 p-4 bg-gray-50 border border-gray-200 rounded-lg">
            <p className="text-sm text-gray-700">{purchaseMessage}</p>
          </div>
        )}
      </div>

      {/* Package Comparison Table */}
      <div className="mb-12 bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Package Comparison</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Package</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Credits</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Per Credit</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Savings</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {packages.map((pkg) => (
                <tr key={pkg.name} className={pkg.popular ? 'bg-blue-50' : ''}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <span className="text-sm font-medium text-gray-900">{pkg.name}</span>
                      {pkg.popular && (
                        <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          Popular
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{pkg.credits}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{pkg.price}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{pkg.price_per_credit}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {pkg.savings ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        {pkg.savings} off
                      </span>
                    ) : (
                      <span className="text-sm text-gray-400">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Package Cards */}
      <div className="grid md:grid-cols-3 gap-8 mb-12">
        {packages.map((pkg) => (
          <div
            key={pkg.name}
            className={`relative bg-white rounded-2xl shadow-lg p-8 ${pkg.popular ? 'ring-2 ring-blue-500 scale-105' : ''
              }`}
          >
            {pkg.popular && (
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                <span className="bg-blue-500 text-white px-4 py-1 rounded-full text-sm font-medium">
                  Most Popular
                </span>
              </div>
            )}

            <div className="text-center">
              <h3 className="text-2xl font-bold text-gray-900 mb-2">
                {pkg.name}
              </h3>
              <div className="text-4xl font-bold text-blue-600 mb-2">
                {pkg.price}
              </div>
              <div className="text-lg text-gray-600 mb-2">
                {pkg.credits} Credits
              </div>
              <div className="text-sm text-gray-500 mb-4">
                {pkg.price_per_credit} per credit
              </div>
              <p className="text-gray-500 mb-6">
                {pkg.description}
              </p>

              {/* Features List */}
              <ul className="text-left mb-8 space-y-2">
                {pkg.features.map((feature, index) => (
                  <li key={index} className="flex items-center text-sm text-gray-600">
                    <svg className="w-4 h-4 text-green-500 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handlePurchase(pkg)}
                disabled={purchaseLoading === pkg.name}
                className={`w-full font-medium py-3 px-6 rounded-lg transition-colors ${pkg.popular
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-gray-600 hover:bg-gray-700 text-white'
                  } ${purchaseLoading === pkg.name ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {purchaseLoading === pkg.name ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Processing...
                  </div>
                ) : (
                  'Purchase Package'
                )}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Current Balance and Value Proposition */}
      <div className="grid md:grid-cols-2 gap-8">
        <div className="bg-blue-50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Current Balance: {session.user.credits} Credits
          </h3>
          <p className="text-gray-600">
            Each smile makeover uses 1 credit. Purchase more credits to continue using our service.
          </p>
        </div>

        <div className="bg-green-50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            💡 Value Proposition
          </h3>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• Professional AI-powered smile enhancement</li>
            <li>• Instant results in seconds</li>
            <li>• Multiple shade options available</li>
            <li>• Save up to 30% with larger packages</li>
          </ul>
        </div>
      </div>

      {/* Payment Integration Notice */}
      <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-yellow-800">
              Payment Integration Coming Soon
            </h3>
            <div className="mt-2 text-sm text-yellow-700">
              <p>
                We're currently logging purchase attempts for future payment integration.
                Full payment processing will be available in the next update.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}