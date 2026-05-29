import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  createBrowserRouter,
  RouterProvider,
} from "react-router-dom";

import "./index.css";
import App from "./App.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Admin from "./pages/Admin.jsx";
import Products from "./pages/Products.jsx";
import Users from "./pages/Users.jsx";
import RequireAdmin from "./middleware/RequireAdmin.jsx";

const adminRoutes = [
  {
    path: "/admin",
    element: <Admin />,
  },
  {
    path: "/admin/products",
    element: <Products />,
  },
  {
    path: "/admin/users",
    element: <Users />,
  },
];

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
  },
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/register",
    element: <Register />,
  },
  {
    element: <RequireAdmin />,
    children: adminRoutes,
  },
]);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
