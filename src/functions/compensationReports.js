const { app } = require("@azure/functions");
const { sql, getPool } = require("../db/db");

// 1. Total bonus paid
app.http("TotalBonus", {
    methods: ["GET"],
    authLevel: "anonymous",
    route: "reports/total-bonus",
    handler: async (request, context) => {
        try {
            const pool = await getPool();

            const result = await pool.request().query(`
                SELECT COALESCE(SUM(Bonus), 0) AS TotalBonus
                FROM Employee
            `);

            return {
                status: 200,
                jsonBody: result.recordset[0]
            };
        } catch (error) {
            context.error("TotalBonus error:", error);

            return {
                status: 500,
                jsonBody: { error: "Failed to calculate total bonus" }
            };
        }
    }
});


// 2. Employees who never received a bonus
app.http("EmployeesWithoutBonus", {
    methods: ["GET"],
    authLevel: "anonymous",
    route: "reports/no-bonus",
    handler: async (request, context) => {
        try {
            const pool = await getPool();

            const result = await pool.request().query(`
                SELECT
                    EmployeeID,
                    FirstName,
                    LastName,
                    DepartmentID,
                    Salary,
                    Bonus,
                    HireDate
                FROM Employee
                WHERE Bonus IS NULL OR Bonus = 0
                ORDER BY EmployeeID
            `);

            return {
                status: 200,
                jsonBody: result.recordset
            };
        } catch (error) {
            context.error("EmployeesWithoutBonus error:", error);

            return {
                status: 500,
                jsonBody: { error: "Failed to retrieve employees without bonus" }
            };
        }
    }
});


// 3. Bonus as percentage of salary
app.http("BonusPercentage", {
    methods: ["GET"],
    authLevel: "anonymous",
    route: "reports/bonus-percentage",
    handler: async (request, context) => {
        try {
            const pool = await getPool();

            const result = await pool.request().query(`
                SELECT
                    EmployeeID,
                    FirstName,
                    LastName,
                    Salary,
                    Bonus,
                    ROUND((Bonus / NULLIF(Salary, 0)) * 100, 2)
                        AS BonusPercentage
                FROM Employee
                WHERE Bonus IS NOT NULL
                ORDER BY EmployeeID
            `);

            return {
                status: 200,
                jsonBody: result.recordset
            };
        } catch (error) {
            context.error("BonusPercentage error:", error);

            return {
                status: 500,
                jsonBody: { error: "Failed to calculate bonus percentage" }
            };
        }
    }
});


// 4. Departments where total bonus > average salary
app.http("DepartmentBonusComparison", {
    methods: ["GET"],
    authLevel: "anonymous",
    route: "reports/department-bonus",
    handler: async (request, context) => {
        try {
            const pool = await getPool();

            const result = await pool.request().query(`
                SELECT
                    d.DepartmentID,
                    d.DepartmentName,
                    SUM(COALESCE(e.Bonus, 0)) AS TotalBonus,
                    AVG(e.Salary) AS AverageSalary
                FROM Department d
                INNER JOIN Employee e
                    ON d.DepartmentID = e.DepartmentID
                GROUP BY
                    d.DepartmentID,
                    d.DepartmentName
                HAVING
                    SUM(COALESCE(e.Bonus, 0)) > AVG(e.Salary)
                ORDER BY TotalBonus DESC
            `);

            return {
                status: 200,
                jsonBody: result.recordset
            };
        } catch (error) {
            context.error("DepartmentBonusComparison error:", error);

            return {
                status: 500,
                jsonBody: { error: "Failed to calculate department bonus comparison" }
            };
        }
    }
});


// 5. Employees ranked by bonus
app.http("BonusRanking", {
    methods: ["GET"],
    authLevel: "anonymous",
    route: "reports/bonus-ranking",
    handler: async (request, context) => {
        try {
            const pool = await getPool();

            const result = await pool.request().query(`
                SELECT
                    EmployeeID,
                    FirstName,
                    LastName,
                    Salary,
                    Bonus,
                    RANK() OVER (
                        ORDER BY
                            CASE
                                WHEN Bonus IS NULL THEN 1
                                ELSE 0
                            END,
                            Bonus DESC
                    ) AS BonusRank
                FROM Employee
                ORDER BY
                    CASE
                        WHEN Bonus IS NULL THEN 1
                        ELSE 0
                    END,
                    Bonus DESC
            `);

            return {
                status: 200,
                jsonBody: result.recordset
            };
        } catch (error) {
            context.error("BonusRanking error:", error);

            return {
                status: 500,
                jsonBody: { error: "Failed to rank employees by bonus" }
            };
        }
    }
});


// 6. Highest salary and highest total compensation
app.http("HighestSalary", {
    methods: ["GET"],
    authLevel: "anonymous",
    route: "reports/highest-salary",
    handler: async (request, context) => {
        try {
            const pool = await getPool();

            const highestSalaryResult = await pool.request().query(`
                SELECT TOP 1
                    EmployeeID,
                    FirstName,
                    LastName,
                    Salary,
                    Bonus,
                    DepartmentID,
                    HireDate
                FROM Employee
                ORDER BY Salary DESC
            `);

            const highestCompensationResult = await pool.request().query(`
                SELECT TOP 1
                    EmployeeID,
                    FirstName,
                    LastName,
                    Salary,
                    Bonus,
                    Salary + COALESCE(Bonus, 0) AS TotalCompensation
                FROM Employee
                ORDER BY Salary + COALESCE(Bonus, 0) DESC
            `);

            if (highestSalaryResult.recordset.length === 0) {
                return {
                    status: 404,
                    jsonBody: { error: "No employees found" }
                };
            }

            const highestSalaryEmployee = highestSalaryResult.recordset[0];
            const highestCompensationEmployee =
                highestCompensationResult.recordset[0];

            return {
                status: 200,
                jsonBody: {
                    highestBaseSalaryEmployee: highestSalaryEmployee,
                    highestTotalCompensationEmployee:
                        highestCompensationEmployee,
                    samePerson:
                        highestSalaryEmployee.EmployeeID ===
                        highestCompensationEmployee.EmployeeID
                }
            };
        } catch (error) {
            context.error("HighestSalary error:", error);

            return {
                status: 500,
                jsonBody: {
                    error: "Failed to calculate salary and compensation report"
                }
            };
        }
    }
});