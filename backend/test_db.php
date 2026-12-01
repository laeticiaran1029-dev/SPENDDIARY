
<?php

$host = "localhost";
$dbname = "spenddiary";
$username = "root";
$password = "";

try {
    $bdd = new PDO(
        "mysql:host=$host;dbname=$dbname;charset=utf8mb4",
        $username,
        $password
    );

    echo "Connexion à SpendDiary réussie !";

} catch (PDOException $e) {
    echo "Erreur de connexion : " . $e->getMessage();
}
