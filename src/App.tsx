/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 text-center">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 max-w-2xl w-full">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">TechServe Modular Backend</h1>
        <p className="text-gray-500 mb-8">Production-ready Express.js + Prisma API for Services, Licenses, & AMC.</p>
        
        <div className="grid gap-4 md:grid-cols-2 text-left">
          <div className="p-4 rounded-lg bg-blue-50 border border-blue-100">
            <h3 className="font-semibold text-blue-800">Auth & Users</h3>
            <p className="text-sm text-blue-600 font-mono mt-1">/api/auth/register</p>
            <p className="text-sm text-blue-600 font-mono">/api/auth/login</p>
          </div>
          <div className="p-4 rounded-lg bg-green-50 border border-green-100">
            <h3 className="font-semibold text-green-800">Subscriptions</h3>
            <p className="text-sm text-green-600 font-mono mt-1">/api/plans</p>
            <p className="text-sm text-green-600 font-mono">/api/subscriptions</p>
          </div>
          <div className="p-4 rounded-lg bg-orange-50 border border-orange-100">
            <h3 className="font-semibold text-orange-800">Purchases & Licenses</h3>
            <p className="text-sm text-orange-600 font-mono mt-1">/api/products</p>
            <p className="text-sm text-orange-600 font-mono">/api/orders</p>
            <p className="text-sm text-orange-600 font-mono">/api/licenses</p>
          </div>
          <div className="p-4 rounded-lg bg-purple-50 border border-purple-100">
            <h3 className="font-semibold text-purple-800">AMC & Services</h3>
            <p className="text-sm text-purple-600 font-mono mt-1">/api/devices</p>
            <p className="text-sm text-purple-600 font-mono">/api/amc-contracts</p>
            <p className="text-sm text-purple-600 font-mono">/api/service-visits</p>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-gray-100">
          <p className="text-sm text-gray-400">Razorpay Webhooks Active • Cron Reminders Configured</p>
          <a href="/api/health" target="_blank" rel="noreferrer" className="inline-block mt-4 text-sm font-medium text-blue-600 hover:text-blue-800">
            Check API Health &rarr;
          </a>
        </div>
      </div>
    </div>
  );
}
