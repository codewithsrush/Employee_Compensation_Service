const { app } = require("@azure/functions");
const { sql, getPool } = require("../db/db");

app.http("CreateEmployee", {
    methods: ["POST"],
    authLevel: "anonymous",
    route: "employees",
    handler: async (request, context) => {
        try {
            const body = await request.json();

            const {
                firstName,
                lastName,
                departmentId,
                salary,
                bonus,
                hireDate
            } = body;

            if (!firstName || !lastName || !departmentId || salary == null || !hireDate) {
                return {
                    status: 400,
                    jsonBody: {
                        error: "firstName, lastName, departmentId, salary and hireDate are required"
                    }
                };
            }

            const pool = await getPool();

            const result = await pool.request()
                .input("firstName", sql.VarChar(50), firstName)
                .input("lastName", sql.VarChar(50), lastName)
                .input("departmentId", sql.Int, departmentId)
                .input("salary", sql.Decimal(12, 2), salary)
                .input("bonus", sql.Decimal(12, 2), bonus ?? null)
                .input("hireDate", sql.Date, hireDate)
                .query(`
                    INSERT INTO Employee
                    (FirstName, LastName, DepartmentID, Salary, Bonus, HireDate)
                    OUTPUT INSERTED.EmployeeID
                    VALUES
                    (@firstName, @lastName, @departmentId, @salary, @bonus, @hireDate)
                `);

            return {
                status: 201,
                jsonBody: {
                    message: "Employee created successfully",
                    employeeId: result.recordset[0].EmployeeID
                }
            };
        } catch (error) {
            context.error("CreateEmployee error:", error);

            return {
                status: 500,
                jsonBody: {
                    error: "Failed to create employee"
                }
            };
        }
    }
});