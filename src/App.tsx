import { loadStripe } from '@stripe/stripe-js'
import { Elements } from '@stripe/react-stripe-js'
import BodyRokCheckout from './components/checkout-v2'
import './App.css'

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY)

function App() {
  return (
    <Elements stripe={stripePromise}>
      <BodyRokCheckout />
    </Elements>
  )
}

export default App
