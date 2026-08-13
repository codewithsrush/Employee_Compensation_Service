const { app } = require("@azure/functions");
const { sql, getPool } = require("../db/db");

app.http("GetEmployees", {
    methods: ["GET"],
    authLevel: "anonymous",
    route: "employees",
    handler: async (request, context) => {
        try {
            const departmentId = request.query.get("departmentId");

            const pool = await getPool();

            let query = `
                SELECT
                    e.EmployeeID,
                    e.FirstName,
                    e.LastName,
                    e.DepartmentID,
                    d.DepartmentName,
                    d.Location,
                    e.Salary,
                    e.Bonus,
                    e.HireDate
                FROM Employee e
                INNER JOIN Department d
                    ON e.DepartmentID = d.DepartmentID
            `;

            const requestQuery = pool.request();

            if (departmentId) {
                query += ` WHERE e.DepartmentID = @departmentId`;
                requestQuery.input(
                    "departmentId",
                    sql.Int,
                    parseInt(departmentId)
                );
            }

            query += ` ORDER BY e.EmployeeID`;

            const result = await requestQuery.query(query);

            return {
                status: 200,
                jsonBody: result.recordset
            };
        } catch (error) {
            context.error("GetEmployees error:", error);

            return {
                status: 500,
                jsonBody: {
                    error: "Failed to retrieve employees"
                }
            };
        }
    }
});