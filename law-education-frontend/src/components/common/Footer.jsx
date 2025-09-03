import React from 'react'

const Footer = () => (
  <footer className="bg-gray-900 text-white mt-auto">
    <div className="max-w-7xl mx-auto px-4 py-12 text-center">
      <div className="flex flex-wrap justify-center space-x-8 mb-8">
        <a href="/about" className="text-gray-300 hover:text-white transition font-medium">
          About Us
        </a>
        <a href="/contact" className="text-gray-300 hover:text-white transition font-medium">
          Contact
        </a>
        <a href="/privacy" className="text-gray-300 hover:text-white transition font-medium">
          Privacy Policy
        </a>
        <a href="/terms" className="text-gray-300 hover:text-white transition font-medium">
          Terms of Service
        </a>
      </div>
      <div className="border-t border-gray-800 pt-6">
        <p className="text-gray-400 text-sm">
          © {new Date().getFullYear()} Law Education Platform. All rights reserved.
        </p>
      </div>
    </div>
  </footer>
)

export default Footer
