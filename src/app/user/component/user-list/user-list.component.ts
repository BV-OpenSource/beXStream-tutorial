import { Component, OnInit } from '@angular/core';
import { PaginatorDto } from 'src/app/lib/models/paginator.dto';
import { UserService } from '../../services/user.service';
import { FormBuilder, Validators } from '@angular/forms';
import { Role } from '../../models/role';
import { User } from '../../models/user';
import { RoleService } from '../../services/role.service';

@Component({
  selector: 'app-user-list',
  templateUrl: './user-list.component.html',
  styleUrls: ['./user-list.component.less']
})
export class UserListComponent implements OnInit {

  users: User[] = [];
  roles: Role[] = [];
  paginator: PaginatorDto = new PaginatorDto();

  updateUserForm = this.formBuilder.group({
    username: '',
    description: '',
    password: ''
  });

  createUserForm = this.formBuilder.group({
    username: '',
    description: '',
    password: '',
    email: '',
    role: [null, Validators.required]
  });

  editingUser: User = null;

  constructor(private formBuilder: FormBuilder,
    private userService: UserService,
    private roleService: RoleService) { }

  ngOnInit(): void {
    this.paginator.limit = 0;
    this.listUsers();
    this.getAllRoles();
  }

  private getAllRoles() {
    this.roleService
      .getAll()
      .subscribe((roles) => {
        this.roles = roles;
      });
  }

  private listUsers() {
    this.userService
      .getAllUsers(this.paginator)
      .subscribe((users) => {
        this.users = users;
      })
  }

  editUser(user: User) {
    this.editingUser = user;

    this.updateUserForm.patchValue({
      username: user.username,
      description: user.description,
      password: ''
    });
  }

  updateUser() {
    const updateUserFormValues = this.updateUserForm.value;
    const updatedUser: User = {
      ...this.editingUser,
      username: updateUserFormValues.username,
      description: updateUserFormValues.description
    };
    if (updateUserFormValues.password) {
      // Send the hash only for a new password. An empty hash erases the current password.
      updatedUser.hash = updateUserFormValues.password;
    }

    this.userService
      .update(updatedUser)
      .subscribe((user) => {
        alert(`${user.username} has been successfully updated!`);
        this.editingUser = null;
        this.updateUserForm.reset();
        this.listUsers();
      });
  }

  deleteUser(user: User) {
    this.userService
      .delete(user)
      .subscribe(result => {
        alert(`${user.username} has been successfully deleted!`);
        this.listUsers();
      });
  }

  createUser() {
    const createUserFormValues = this.createUserForm.value;

    const newUser = new User();

    newUser.username = createUserFormValues.username;
    newUser.description = createUserFormValues.description;
    newUser.hash = createUserFormValues.password;
    newUser.email = createUserFormValues.email;
    newUser.roles = [createUserFormValues.role];

    this.userService
      .register(newUser)
      .subscribe((user) => {
        this.listUsers();
      });
  }

}
