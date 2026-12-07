const express = require("express");
const request = require("supertest");

const mockDB = {
  updateUser: jest.fn(),
};

const mockSetAuth = jest.fn();
let mockCurrentUser = {
  id: 1,
  isRole: jest.fn().mockReturnValue(false),
};

const mockAuthenticateToken = jest.fn((req, res, next) => {
  req.user = mockCurrentUser;
  next();
});

jest.mock("../database/database.js", () => ({
  DB: mockDB,
  Role: {
    Admin: "admin",
  },
}));

jest.mock("./authRouter.js", () => ({
  authRouter: {
    authenticateToken: mockAuthenticateToken,
  },
  setAuth: mockSetAuth,
}));

const userRouter = require("./userRouter");
const app = express();
app.use(express.json());
app.use("/user", userRouter);
app.use((err, req, res, next) => {
  void next;
  res.status(err.statusCode ?? 500).json({ message: err.message });
});

beforeEach(() => {
  jest.clearAllMocks();
  mockCurrentUser = {
    id: 1,
    isRole: jest.fn().mockReturnValue(false),
  };
});

test("does not allow a user to update another account with its password", async () => {
  const response = await request(app)
    .put("/user/2")
    .send({ name: "Changed by another user", password: "target-password" });

  expect(response.status).toBe(403);
  expect(response.body).toEqual({ message: "unauthorized" });
  expect(mockDB.updateUser).not.toHaveBeenCalled();
  expect(mockSetAuth).not.toHaveBeenCalled();
});

test("allows an administrator to update another user", async () => {
  mockCurrentUser.isRole.mockImplementation((role) => role === "admin");
  const updatedUser = {
    id: 2,
    name: "Updated target",
    email: "target@example.test",
    roles: [],
  };
  mockDB.updateUser.mockResolvedValue(updatedUser);
  mockSetAuth.mockResolvedValue("new-token");

  const response = await request(app)
    .put("/user/2")
    .send({ name: updatedUser.name });

  expect(response.status).toBe(200);
  expect(mockDB.updateUser).toHaveBeenCalledWith(
    2,
    updatedUser.name,
    undefined,
    undefined,
  );
  expect(mockSetAuth).toHaveBeenCalledWith(updatedUser);
});
