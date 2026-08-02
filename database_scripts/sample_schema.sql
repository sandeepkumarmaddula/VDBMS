create database swiggycloneDB;

use swiggycloneDB;

#creation of table users to store users
create table users(user_id int primary key, user_name varchar(25), address varchar(40), mobile integer, email varchar(30));


alter table users modify mobile integer not null;


alter table users modify user_id int auto_increment;


alter table users modify email varchar(30) unique;

desc users;

#creation of table orders
create table orders
    ( order_id int primary key auto_increment, user_id int, item varchar(20), quantity int check(quantity>0) not null, price decimal(10,2), discount decimal(10,2), total_price int,
     foreign key(user_id) references users(user_id) on delete cascade);

desc orders;


CREATE TABLE returns( return_id INT PRIMARY KEY AUTO_INCREMENT,
                                                order_id INT, user_id INT, item VARCHAR(100),
                                                                                amount DECIMAL(10,2),
                     FOREIGN KEY(order_id) REFERENCES Orders(order_id),
                     FOREIGN KEY(user_id) REFERENCES users(user_id));

desc returns;


CREATE TABLE OrderStatus( status_id INT PRIMARY KEY AUTO_INCREMENT,
                                                    order_id INT, status ENUM('Pending','Success','Return'),
                         FOREIGN KEY(order_id) REFERENCES Orders(order_id));

desc orderstatus;


CREATE TABLE Compensation( comp_id INT PRIMARY KEY AUTO_INCREMENT,
                                                   user_id INT, order_id INT, item VARCHAR(100),
                                                                                   compensation DECIMAL(10,2),
                          FOREIGN KEY(user_id) REFERENCES Users(user_id),
                          FOREIGN KEY(order_id) REFERENCES Orders(order_id));

desc compensation;


CREATE TABLE Feedback( feedback_id INT PRIMARY KEY AUTO_INCREMENT,
                                                   user_id INT, feedback TEXT,
                      FOREIGN KEY(user_id) REFERENCES Users(user_id));

desc feedback;


CREATE TABLE Payments ( payment_id INT PRIMARY KEY AUTO_INCREMENT,
                                                   user_id INT, order_id INT, amount DECIMAL(10,2),
                                                                                     status ENUM('Pending','Paid','Failed'),
                       FOREIGN KEY(user_id) REFERENCES Users(user_id),
                       FOREIGN KEY(order_id) REFERENCES Orders(order_id));

desc payments;


CREATE TABLE Complaints ( complaint_id INT PRIMARY KEY AUTO_INCREMENT,
                                                       order_id INT NOT NULL,
                                                                    user_id INT NOT NULL,
                                                                                complaint_type ENUM ( 'Late Delivery', 'Wrong Item', 'Missing Item', 'Poor Food Quality', 'Damaged Package', 'Rude Delivery Partner', 'Payment Issue', 'Other' ),
                                                                                               complaint_description VARCHAR(255),
                                                                                                                     complaint_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                                                                                                                                      status ENUM ( 'Open', 'In Progress', 'Resolved', 'Closed' ) DEFAULT 'Open',
                         FOREIGN KEY(order_id) REFERENCES Orders(order_id),
                         FOREIGN KEY(user_id) REFERENCES Users(user_id));

#Trigger trg_orderstatus
for the data adding onto the orderstatus after the
order inserted
DELIMITER //
CREATE TRIGGER trg_OrderStatus AFTER
INSERT ON Orders
FOR EACH ROW BEGIN
INSERT INTO OrderStatus(order_id,status)
VALUES (NEW.order_id,
        'Pending'); END // #Trigger
for after inserting the
values in the orders table then inserting auto on the payments
DELIMITER //
CREATE TRIGGER trg_Payment AFTER
INSERT ON Orders
FOR EACH ROW BEGIN
INSERT INTO Payments(user_id, order_id, amount, status)
VALUES (NEW.user_id,
        NEW.order_id,
        NEW.total_price,
        'Pending'); END // #Triggers to the check the orderstatus after we return it into the returns table
DELIMITER //
CREATE TRIGGER trg_Return AFTER
INSERT ON Returns
FOR EACH ROW BEGIN
UPDATE OrderStatus
SET status='Return'
WHERE order_id=NEW.order_id; END // #Trigger to check the payment status
DELIMITER //
CREATE TRIGGER trg_PaymentSuccess AFTER
UPDATE ON Payments
FOR EACH ROW BEGIN IF NEW.status='Paid' THEN
UPDATE OrderStatus
SET status='Success'
WHERE order_id=NEW.order_id; END IF; END //
DELIMITER ;

#procedure to add the users in the table
DELIMITER //
CREATE PROCEDURE AddUser (IN p_name VARCHAR(100), IN p_address VARCHAR(200), IN p_mobile VARCHAR(15), IN p_email VARCHAR(100)) BEGIN
INSERT INTO Users(user_name,address,mobile,email)
VALUES(p_name,
       p_address,
       p_mobile,
       p_email); END //
DELIMITER ;

#procedure to add orders
DELIMITER //
CREATE PROCEDURE AddOrder (IN p_userId INT, IN p_item VARCHAR(100), IN p_quantity INT, IN p_price DECIMAL(10,2), IN p_discount DECIMAL(10,2)) BEGIN
INSERT INTO Orders (user_id, item, quantity, price, discount, total_price)
VALUES (p_userId,
        p_item,
        p_quantity,
        p_price,
        p_discount,
        (p_quantity*p_price)-p_discount); END //
DELIMITER ;

#procedure to add the complaints to the table of complainents
DELIMITER //
CREATE PROCEDURE AddComplaint ( IN p_orderId INT, IN p_userId INT, IN p_complaint_type ENUM( 'Late Delivery', 'Wrong Item', 'Missing Item', 'Poor Food Quality', 'Damaged Package', 'Rude Delivery Partner', 'Payment Issue', 'Other' ), IN p_complaint_description VARCHAR(255)) BEGIN
INSERT INTO Complaints ( order_id, user_id, complaint_type, complaint_description )
VALUES ( p_orderId,
         p_userId,
         p_complaint_type,
         p_complaint_description ); END //
DELIMITER ;

#procedure to
delete user
DELIMITER //
CREATE PROCEDURE DeleteUser (IN p_userid INT) BEGIN
DELETE
FROM Users
WHERE user_id=p_user_id; END //
DELIMITER ;

#procedure to
delete
order
from table
DELIMITER //
CREATE PROCEDURE DeleteOrder (IN p_orderId INT) BEGIN
DELETE
FROM Orders
WHERE order_id=p_order_id; END //
DELIMITER ;

use swiggycloneDB;


UPDATE Payments
SET status='Paid'
WHERE payment_id=10;


INSERT INTO Returns(order_id,user_id,item,amount)
VALUES (2,
        2,
        'Veg Pizza',
        320), (5,
               5,
               'Paneer Pizza',
               360), (8,
                      8,
                      'French Fries',
                      290), (10,
                             10,
                             'Coke',
                             200);


INSERT INTO Compensation(user_id,order_id,item,compensation)
VALUES (2,
        2,
        'Veg Pizza',
        100), (5,
               5,
               'Paneer Pizza',
               120), (8,
                      8,
                      'French Fries',
                      80), (10,
                            10,
                            'Coke',
                            50);


INSERT INTO Feedback(user_id,feedback)
VALUES (1,
        'Excellent Food'), (2,
                            'Delivery was Fast'), (3,
                                                   'Very Tasty'), (4,
                                                                   'Packaging was Good'), (5,
                                                                                           'Loved the Pizza'), (6,
                                                                                                                'Nice Experience'), (7,
                                                                                                                                     'Affordable Prices'), (8,
                                                                                                                                                            'Need Better Packing'), (9,
                                                                                                                                                                                     'Delivery was Late'), (10,
                                                                                                                                                                                                            'Will Order Again');

use swiggyclonedb;

show tables;


select *
from compensation;


select *
from feedback;


select *
from orders;


select *
from orderstatus;


select *
from payments;


select *
from returns;


select *
from users;


select *
from complaints;

