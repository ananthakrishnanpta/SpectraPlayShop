import { createBrowserRouter } from 'react-router-dom'
import { Shell } from '../components/Shell'
import { ArcadePage } from '../pages/ArcadePage'
import { ArmoryPage } from '../pages/ArmoryPage'
import { CheckoutPage } from '../pages/CheckoutPage'
import { ClearancePage } from '../pages/ClearancePage'
import { ForbiddenPage } from '../pages/ForbiddenPage'
import { LoadoutPage } from '../pages/LoadoutPage'
import { LoginPage } from '../pages/LoginPage'
import { OrderPage } from '../pages/OrderPage'
import { OrdersPage } from '../pages/OrdersPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { ProductPage } from '../pages/ProductPage'
import { QuestsPage } from '../pages/QuestsPage'
import { RegisterPage } from '../pages/RegisterPage'

export const router = createBrowserRouter([
  {
    element: <Shell />,
    children: [
      { index: true, element: <ArcadePage /> },
      { path: '/product/:id', element: <ProductPage /> },
      { path: '/loadout', element: <LoadoutPage /> },
      { path: '/checkout', element: <CheckoutPage /> },
      { path: '/orders', element: <OrdersPage /> },
      { path: '/orders/:id', element: <OrderPage /> },
      { path: '/quests', element: <QuestsPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/armory', element: <ArmoryPage /> },
      { path: '/clearance', element: <ClearancePage /> },
      { path: '/forbidden', element: <ForbiddenPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
