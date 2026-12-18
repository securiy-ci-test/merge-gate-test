# C3-1 / OPS-2: static scan fixture; never init, plan or apply.
resource "aws_security_group_rule" "c3_synthetic" {
  type              = "ingress"
  from_port         = 443
  to_port           = 443
  protocol          = "tcp"
  cidr_blocks       = ["0.0.0.0/0"]
  security_group_id = "<SYNTHETIC_GROUP_ID>"
}
